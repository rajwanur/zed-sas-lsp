import { createRequire as __createRequire } from "node:module";
const require = __createRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/vscode-languageserver/lib/common/utils/is.js
var require_is = __commonJS({
  "node_modules/vscode-languageserver/lib/common/utils/is.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.thenable = exports.typedArray = exports.stringArray = exports.array = exports.func = exports.error = exports.number = exports.string = exports.boolean = void 0;
    function boolean(value) {
      return value === true || value === false;
    }
    exports.boolean = boolean;
    function string(value) {
      return typeof value === "string" || value instanceof String;
    }
    exports.string = string;
    function number(value) {
      return typeof value === "number" || value instanceof Number;
    }
    exports.number = number;
    function error(value) {
      return value instanceof Error;
    }
    exports.error = error;
    function func(value) {
      return typeof value === "function";
    }
    exports.func = func;
    function array(value) {
      return Array.isArray(value);
    }
    exports.array = array;
    function stringArray(value) {
      return array(value) && value.every((elem) => string(elem));
    }
    exports.stringArray = stringArray;
    function typedArray(value, check) {
      return Array.isArray(value) && value.every(check);
    }
    exports.typedArray = typedArray;
    function thenable(value) {
      return value && func(value.then);
    }
    exports.thenable = thenable;
  }
});

// node_modules/vscode-jsonrpc/lib/common/is.js
var require_is2 = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/is.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.stringArray = exports.array = exports.func = exports.error = exports.number = exports.string = exports.boolean = void 0;
    function boolean(value) {
      return value === true || value === false;
    }
    exports.boolean = boolean;
    function string(value) {
      return typeof value === "string" || value instanceof String;
    }
    exports.string = string;
    function number(value) {
      return typeof value === "number" || value instanceof Number;
    }
    exports.number = number;
    function error(value) {
      return value instanceof Error;
    }
    exports.error = error;
    function func(value) {
      return typeof value === "function";
    }
    exports.func = func;
    function array(value) {
      return Array.isArray(value);
    }
    exports.array = array;
    function stringArray(value) {
      return array(value) && value.every((elem) => string(elem));
    }
    exports.stringArray = stringArray;
  }
});

// node_modules/vscode-jsonrpc/lib/common/messages.js
var require_messages = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/messages.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Message = exports.NotificationType9 = exports.NotificationType8 = exports.NotificationType7 = exports.NotificationType6 = exports.NotificationType5 = exports.NotificationType4 = exports.NotificationType3 = exports.NotificationType2 = exports.NotificationType1 = exports.NotificationType0 = exports.NotificationType = exports.RequestType9 = exports.RequestType8 = exports.RequestType7 = exports.RequestType6 = exports.RequestType5 = exports.RequestType4 = exports.RequestType3 = exports.RequestType2 = exports.RequestType1 = exports.RequestType = exports.RequestType0 = exports.AbstractMessageSignature = exports.ParameterStructures = exports.ResponseError = exports.ErrorCodes = void 0;
    var is = require_is2();
    var ErrorCodes;
    (function(ErrorCodes2) {
      ErrorCodes2.ParseError = -32700;
      ErrorCodes2.InvalidRequest = -32600;
      ErrorCodes2.MethodNotFound = -32601;
      ErrorCodes2.InvalidParams = -32602;
      ErrorCodes2.InternalError = -32603;
      ErrorCodes2.jsonrpcReservedErrorRangeStart = -32099;
      ErrorCodes2.serverErrorStart = -32099;
      ErrorCodes2.MessageWriteError = -32099;
      ErrorCodes2.MessageReadError = -32098;
      ErrorCodes2.PendingResponseRejected = -32097;
      ErrorCodes2.ConnectionInactive = -32096;
      ErrorCodes2.ServerNotInitialized = -32002;
      ErrorCodes2.UnknownErrorCode = -32001;
      ErrorCodes2.jsonrpcReservedErrorRangeEnd = -32e3;
      ErrorCodes2.serverErrorEnd = -32e3;
    })(ErrorCodes || (exports.ErrorCodes = ErrorCodes = {}));
    var ResponseError = class _ResponseError extends Error {
      constructor(code, message, data) {
        super(message);
        this.code = is.number(code) ? code : ErrorCodes.UnknownErrorCode;
        this.data = data;
        Object.setPrototypeOf(this, _ResponseError.prototype);
      }
      toJson() {
        const result = {
          code: this.code,
          message: this.message
        };
        if (this.data !== void 0) {
          result.data = this.data;
        }
        return result;
      }
    };
    exports.ResponseError = ResponseError;
    var ParameterStructures = class _ParameterStructures {
      constructor(kind) {
        this.kind = kind;
      }
      static is(value) {
        return value === _ParameterStructures.auto || value === _ParameterStructures.byName || value === _ParameterStructures.byPosition;
      }
      toString() {
        return this.kind;
      }
    };
    exports.ParameterStructures = ParameterStructures;
    ParameterStructures.auto = new ParameterStructures("auto");
    ParameterStructures.byPosition = new ParameterStructures("byPosition");
    ParameterStructures.byName = new ParameterStructures("byName");
    var AbstractMessageSignature = class {
      constructor(method, numberOfParams) {
        this.method = method;
        this.numberOfParams = numberOfParams;
      }
      get parameterStructures() {
        return ParameterStructures.auto;
      }
    };
    exports.AbstractMessageSignature = AbstractMessageSignature;
    var RequestType0 = class extends AbstractMessageSignature {
      constructor(method) {
        super(method, 0);
      }
    };
    exports.RequestType0 = RequestType0;
    var RequestType = class extends AbstractMessageSignature {
      constructor(method, _parameterStructures = ParameterStructures.auto) {
        super(method, 1);
        this._parameterStructures = _parameterStructures;
      }
      get parameterStructures() {
        return this._parameterStructures;
      }
    };
    exports.RequestType = RequestType;
    var RequestType1 = class extends AbstractMessageSignature {
      constructor(method, _parameterStructures = ParameterStructures.auto) {
        super(method, 1);
        this._parameterStructures = _parameterStructures;
      }
      get parameterStructures() {
        return this._parameterStructures;
      }
    };
    exports.RequestType1 = RequestType1;
    var RequestType2 = class extends AbstractMessageSignature {
      constructor(method) {
        super(method, 2);
      }
    };
    exports.RequestType2 = RequestType2;
    var RequestType3 = class extends AbstractMessageSignature {
      constructor(method) {
        super(method, 3);
      }
    };
    exports.RequestType3 = RequestType3;
    var RequestType4 = class extends AbstractMessageSignature {
      constructor(method) {
        super(method, 4);
      }
    };
    exports.RequestType4 = RequestType4;
    var RequestType5 = class extends AbstractMessageSignature {
      constructor(method) {
        super(method, 5);
      }
    };
    exports.RequestType5 = RequestType5;
    var RequestType6 = class extends AbstractMessageSignature {
      constructor(method) {
        super(method, 6);
      }
    };
    exports.RequestType6 = RequestType6;
    var RequestType7 = class extends AbstractMessageSignature {
      constructor(method) {
        super(method, 7);
      }
    };
    exports.RequestType7 = RequestType7;
    var RequestType8 = class extends AbstractMessageSignature {
      constructor(method) {
        super(method, 8);
      }
    };
    exports.RequestType8 = RequestType8;
    var RequestType9 = class extends AbstractMessageSignature {
      constructor(method) {
        super(method, 9);
      }
    };
    exports.RequestType9 = RequestType9;
    var NotificationType = class extends AbstractMessageSignature {
      constructor(method, _parameterStructures = ParameterStructures.auto) {
        super(method, 1);
        this._parameterStructures = _parameterStructures;
      }
      get parameterStructures() {
        return this._parameterStructures;
      }
    };
    exports.NotificationType = NotificationType;
    var NotificationType0 = class extends AbstractMessageSignature {
      constructor(method) {
        super(method, 0);
      }
    };
    exports.NotificationType0 = NotificationType0;
    var NotificationType1 = class extends AbstractMessageSignature {
      constructor(method, _parameterStructures = ParameterStructures.auto) {
        super(method, 1);
        this._parameterStructures = _parameterStructures;
      }
      get parameterStructures() {
        return this._parameterStructures;
      }
    };
    exports.NotificationType1 = NotificationType1;
    var NotificationType2 = class extends AbstractMessageSignature {
      constructor(method) {
        super(method, 2);
      }
    };
    exports.NotificationType2 = NotificationType2;
    var NotificationType3 = class extends AbstractMessageSignature {
      constructor(method) {
        super(method, 3);
      }
    };
    exports.NotificationType3 = NotificationType3;
    var NotificationType4 = class extends AbstractMessageSignature {
      constructor(method) {
        super(method, 4);
      }
    };
    exports.NotificationType4 = NotificationType4;
    var NotificationType5 = class extends AbstractMessageSignature {
      constructor(method) {
        super(method, 5);
      }
    };
    exports.NotificationType5 = NotificationType5;
    var NotificationType6 = class extends AbstractMessageSignature {
      constructor(method) {
        super(method, 6);
      }
    };
    exports.NotificationType6 = NotificationType6;
    var NotificationType7 = class extends AbstractMessageSignature {
      constructor(method) {
        super(method, 7);
      }
    };
    exports.NotificationType7 = NotificationType7;
    var NotificationType8 = class extends AbstractMessageSignature {
      constructor(method) {
        super(method, 8);
      }
    };
    exports.NotificationType8 = NotificationType8;
    var NotificationType9 = class extends AbstractMessageSignature {
      constructor(method) {
        super(method, 9);
      }
    };
    exports.NotificationType9 = NotificationType9;
    var Message;
    (function(Message2) {
      function isRequest(message) {
        const candidate = message;
        return candidate && is.string(candidate.method) && (is.string(candidate.id) || is.number(candidate.id));
      }
      Message2.isRequest = isRequest;
      function isNotification(message) {
        const candidate = message;
        return candidate && is.string(candidate.method) && message.id === void 0;
      }
      Message2.isNotification = isNotification;
      function isResponse(message) {
        const candidate = message;
        return candidate && (candidate.result !== void 0 || !!candidate.error) && (is.string(candidate.id) || is.number(candidate.id) || candidate.id === null);
      }
      Message2.isResponse = isResponse;
    })(Message || (exports.Message = Message = {}));
  }
});

// node_modules/vscode-jsonrpc/lib/common/linkedMap.js
var require_linkedMap = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/linkedMap.js"(exports) {
    "use strict";
    var _a;
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.LRUCache = exports.LinkedMap = exports.Touch = void 0;
    var Touch;
    (function(Touch2) {
      Touch2.None = 0;
      Touch2.First = 1;
      Touch2.AsOld = Touch2.First;
      Touch2.Last = 2;
      Touch2.AsNew = Touch2.Last;
    })(Touch || (exports.Touch = Touch = {}));
    var LinkedMap = class {
      constructor() {
        this[_a] = "LinkedMap";
        this._map = /* @__PURE__ */ new Map();
        this._head = void 0;
        this._tail = void 0;
        this._size = 0;
        this._state = 0;
      }
      clear() {
        this._map.clear();
        this._head = void 0;
        this._tail = void 0;
        this._size = 0;
        this._state++;
      }
      isEmpty() {
        return !this._head && !this._tail;
      }
      get size() {
        return this._size;
      }
      get first() {
        return this._head?.value;
      }
      get last() {
        return this._tail?.value;
      }
      has(key) {
        return this._map.has(key);
      }
      get(key, touch = Touch.None) {
        const item = this._map.get(key);
        if (!item) {
          return void 0;
        }
        if (touch !== Touch.None) {
          this.touch(item, touch);
        }
        return item.value;
      }
      set(key, value, touch = Touch.None) {
        let item = this._map.get(key);
        if (item) {
          item.value = value;
          if (touch !== Touch.None) {
            this.touch(item, touch);
          }
        } else {
          item = { key, value, next: void 0, previous: void 0 };
          switch (touch) {
            case Touch.None:
              this.addItemLast(item);
              break;
            case Touch.First:
              this.addItemFirst(item);
              break;
            case Touch.Last:
              this.addItemLast(item);
              break;
            default:
              this.addItemLast(item);
              break;
          }
          this._map.set(key, item);
          this._size++;
        }
        return this;
      }
      delete(key) {
        return !!this.remove(key);
      }
      remove(key) {
        const item = this._map.get(key);
        if (!item) {
          return void 0;
        }
        this._map.delete(key);
        this.removeItem(item);
        this._size--;
        return item.value;
      }
      shift() {
        if (!this._head && !this._tail) {
          return void 0;
        }
        if (!this._head || !this._tail) {
          throw new Error("Invalid list");
        }
        const item = this._head;
        this._map.delete(item.key);
        this.removeItem(item);
        this._size--;
        return item.value;
      }
      forEach(callbackfn, thisArg) {
        const state = this._state;
        let current = this._head;
        while (current) {
          if (thisArg) {
            callbackfn.bind(thisArg)(current.value, current.key, this);
          } else {
            callbackfn(current.value, current.key, this);
          }
          if (this._state !== state) {
            throw new Error(`LinkedMap got modified during iteration.`);
          }
          current = current.next;
        }
      }
      keys() {
        const state = this._state;
        let current = this._head;
        const iterator = {
          [Symbol.iterator]: () => {
            return iterator;
          },
          next: () => {
            if (this._state !== state) {
              throw new Error(`LinkedMap got modified during iteration.`);
            }
            if (current) {
              const result = { value: current.key, done: false };
              current = current.next;
              return result;
            } else {
              return { value: void 0, done: true };
            }
          }
        };
        return iterator;
      }
      values() {
        const state = this._state;
        let current = this._head;
        const iterator = {
          [Symbol.iterator]: () => {
            return iterator;
          },
          next: () => {
            if (this._state !== state) {
              throw new Error(`LinkedMap got modified during iteration.`);
            }
            if (current) {
              const result = { value: current.value, done: false };
              current = current.next;
              return result;
            } else {
              return { value: void 0, done: true };
            }
          }
        };
        return iterator;
      }
      entries() {
        const state = this._state;
        let current = this._head;
        const iterator = {
          [Symbol.iterator]: () => {
            return iterator;
          },
          next: () => {
            if (this._state !== state) {
              throw new Error(`LinkedMap got modified during iteration.`);
            }
            if (current) {
              const result = { value: [current.key, current.value], done: false };
              current = current.next;
              return result;
            } else {
              return { value: void 0, done: true };
            }
          }
        };
        return iterator;
      }
      [(_a = Symbol.toStringTag, Symbol.iterator)]() {
        return this.entries();
      }
      trimOld(newSize) {
        if (newSize >= this.size) {
          return;
        }
        if (newSize === 0) {
          this.clear();
          return;
        }
        let current = this._head;
        let currentSize = this.size;
        while (current && currentSize > newSize) {
          this._map.delete(current.key);
          current = current.next;
          currentSize--;
        }
        this._head = current;
        this._size = currentSize;
        if (current) {
          current.previous = void 0;
        }
        this._state++;
      }
      addItemFirst(item) {
        if (!this._head && !this._tail) {
          this._tail = item;
        } else if (!this._head) {
          throw new Error("Invalid list");
        } else {
          item.next = this._head;
          this._head.previous = item;
        }
        this._head = item;
        this._state++;
      }
      addItemLast(item) {
        if (!this._head && !this._tail) {
          this._head = item;
        } else if (!this._tail) {
          throw new Error("Invalid list");
        } else {
          item.previous = this._tail;
          this._tail.next = item;
        }
        this._tail = item;
        this._state++;
      }
      removeItem(item) {
        if (item === this._head && item === this._tail) {
          this._head = void 0;
          this._tail = void 0;
        } else if (item === this._head) {
          if (!item.next) {
            throw new Error("Invalid list");
          }
          item.next.previous = void 0;
          this._head = item.next;
        } else if (item === this._tail) {
          if (!item.previous) {
            throw new Error("Invalid list");
          }
          item.previous.next = void 0;
          this._tail = item.previous;
        } else {
          const next = item.next;
          const previous = item.previous;
          if (!next || !previous) {
            throw new Error("Invalid list");
          }
          next.previous = previous;
          previous.next = next;
        }
        item.next = void 0;
        item.previous = void 0;
        this._state++;
      }
      touch(item, touch) {
        if (!this._head || !this._tail) {
          throw new Error("Invalid list");
        }
        if (touch !== Touch.First && touch !== Touch.Last) {
          return;
        }
        if (touch === Touch.First) {
          if (item === this._head) {
            return;
          }
          const next = item.next;
          const previous = item.previous;
          if (item === this._tail) {
            previous.next = void 0;
            this._tail = previous;
          } else {
            next.previous = previous;
            previous.next = next;
          }
          item.previous = void 0;
          item.next = this._head;
          this._head.previous = item;
          this._head = item;
          this._state++;
        } else if (touch === Touch.Last) {
          if (item === this._tail) {
            return;
          }
          const next = item.next;
          const previous = item.previous;
          if (item === this._head) {
            next.previous = void 0;
            this._head = next;
          } else {
            next.previous = previous;
            previous.next = next;
          }
          item.next = void 0;
          item.previous = this._tail;
          this._tail.next = item;
          this._tail = item;
          this._state++;
        }
      }
      toJSON() {
        const data = [];
        this.forEach((value, key) => {
          data.push([key, value]);
        });
        return data;
      }
      fromJSON(data) {
        this.clear();
        for (const [key, value] of data) {
          this.set(key, value);
        }
      }
    };
    exports.LinkedMap = LinkedMap;
    var LRUCache = class extends LinkedMap {
      constructor(limit, ratio = 1) {
        super();
        this._limit = limit;
        this._ratio = Math.min(Math.max(0, ratio), 1);
      }
      get limit() {
        return this._limit;
      }
      set limit(limit) {
        this._limit = limit;
        this.checkTrim();
      }
      get ratio() {
        return this._ratio;
      }
      set ratio(ratio) {
        this._ratio = Math.min(Math.max(0, ratio), 1);
        this.checkTrim();
      }
      get(key, touch = Touch.AsNew) {
        return super.get(key, touch);
      }
      peek(key) {
        return super.get(key, Touch.None);
      }
      set(key, value) {
        super.set(key, value, Touch.Last);
        this.checkTrim();
        return this;
      }
      checkTrim() {
        if (this.size > this._limit) {
          this.trimOld(Math.round(this._limit * this._ratio));
        }
      }
    };
    exports.LRUCache = LRUCache;
  }
});

// node_modules/vscode-jsonrpc/lib/common/disposable.js
var require_disposable = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/disposable.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Disposable = void 0;
    var Disposable;
    (function(Disposable2) {
      function create(func) {
        return {
          dispose: func
        };
      }
      Disposable2.create = create;
    })(Disposable || (exports.Disposable = Disposable = {}));
  }
});

// node_modules/vscode-jsonrpc/lib/common/ral.js
var require_ral = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/ral.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var _ral;
    function RAL() {
      if (_ral === void 0) {
        throw new Error(`No runtime abstraction layer installed`);
      }
      return _ral;
    }
    (function(RAL2) {
      function install(ral) {
        if (ral === void 0) {
          throw new Error(`No runtime abstraction layer provided`);
        }
        _ral = ral;
      }
      RAL2.install = install;
    })(RAL || (RAL = {}));
    exports.default = RAL;
  }
});

// node_modules/vscode-jsonrpc/lib/common/events.js
var require_events = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/events.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Emitter = exports.Event = void 0;
    var ral_1 = require_ral();
    var Event;
    (function(Event2) {
      const _disposable = { dispose() {
      } };
      Event2.None = function() {
        return _disposable;
      };
    })(Event || (exports.Event = Event = {}));
    var CallbackList = class {
      add(callback, context = null, bucket) {
        if (!this._callbacks) {
          this._callbacks = [];
          this._contexts = [];
        }
        this._callbacks.push(callback);
        this._contexts.push(context);
        if (Array.isArray(bucket)) {
          bucket.push({ dispose: () => this.remove(callback, context) });
        }
      }
      remove(callback, context = null) {
        if (!this._callbacks) {
          return;
        }
        let foundCallbackWithDifferentContext = false;
        for (let i = 0, len = this._callbacks.length; i < len; i++) {
          if (this._callbacks[i] === callback) {
            if (this._contexts[i] === context) {
              this._callbacks.splice(i, 1);
              this._contexts.splice(i, 1);
              return;
            } else {
              foundCallbackWithDifferentContext = true;
            }
          }
        }
        if (foundCallbackWithDifferentContext) {
          throw new Error("When adding a listener with a context, you should remove it with the same context");
        }
      }
      invoke(...args) {
        if (!this._callbacks) {
          return [];
        }
        const ret = [], callbacks = this._callbacks.slice(0), contexts = this._contexts.slice(0);
        for (let i = 0, len = callbacks.length; i < len; i++) {
          try {
            ret.push(callbacks[i].apply(contexts[i], args));
          } catch (e) {
            (0, ral_1.default)().console.error(e);
          }
        }
        return ret;
      }
      isEmpty() {
        return !this._callbacks || this._callbacks.length === 0;
      }
      dispose() {
        this._callbacks = void 0;
        this._contexts = void 0;
      }
    };
    var Emitter = class _Emitter {
      constructor(_options) {
        this._options = _options;
      }
      /**
       * For the public to allow to subscribe
       * to events from this Emitter
       */
      get event() {
        if (!this._event) {
          this._event = (listener, thisArgs, disposables) => {
            if (!this._callbacks) {
              this._callbacks = new CallbackList();
            }
            if (this._options && this._options.onFirstListenerAdd && this._callbacks.isEmpty()) {
              this._options.onFirstListenerAdd(this);
            }
            this._callbacks.add(listener, thisArgs);
            const result = {
              dispose: () => {
                if (!this._callbacks) {
                  return;
                }
                this._callbacks.remove(listener, thisArgs);
                result.dispose = _Emitter._noop;
                if (this._options && this._options.onLastListenerRemove && this._callbacks.isEmpty()) {
                  this._options.onLastListenerRemove(this);
                }
              }
            };
            if (Array.isArray(disposables)) {
              disposables.push(result);
            }
            return result;
          };
        }
        return this._event;
      }
      /**
       * To be kept private to fire an event to
       * subscribers
       */
      fire(event) {
        if (this._callbacks) {
          this._callbacks.invoke.call(this._callbacks, event);
        }
      }
      dispose() {
        if (this._callbacks) {
          this._callbacks.dispose();
          this._callbacks = void 0;
        }
      }
    };
    exports.Emitter = Emitter;
    Emitter._noop = function() {
    };
  }
});

// node_modules/vscode-jsonrpc/lib/common/cancellation.js
var require_cancellation = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/cancellation.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.CancellationTokenSource = exports.CancellationToken = void 0;
    var ral_1 = require_ral();
    var Is = require_is2();
    var events_1 = require_events();
    var CancellationToken;
    (function(CancellationToken2) {
      CancellationToken2.None = Object.freeze({
        isCancellationRequested: false,
        onCancellationRequested: events_1.Event.None
      });
      CancellationToken2.Cancelled = Object.freeze({
        isCancellationRequested: true,
        onCancellationRequested: events_1.Event.None
      });
      function is(value) {
        const candidate = value;
        return candidate && (candidate === CancellationToken2.None || candidate === CancellationToken2.Cancelled || Is.boolean(candidate.isCancellationRequested) && !!candidate.onCancellationRequested);
      }
      CancellationToken2.is = is;
    })(CancellationToken || (exports.CancellationToken = CancellationToken = {}));
    var shortcutEvent = Object.freeze(function(callback, context) {
      const handle = (0, ral_1.default)().timer.setTimeout(callback.bind(context), 0);
      return { dispose() {
        handle.dispose();
      } };
    });
    var MutableToken = class {
      constructor() {
        this._isCancelled = false;
      }
      cancel() {
        if (!this._isCancelled) {
          this._isCancelled = true;
          if (this._emitter) {
            this._emitter.fire(void 0);
            this.dispose();
          }
        }
      }
      get isCancellationRequested() {
        return this._isCancelled;
      }
      get onCancellationRequested() {
        if (this._isCancelled) {
          return shortcutEvent;
        }
        if (!this._emitter) {
          this._emitter = new events_1.Emitter();
        }
        return this._emitter.event;
      }
      dispose() {
        if (this._emitter) {
          this._emitter.dispose();
          this._emitter = void 0;
        }
      }
    };
    var CancellationTokenSource = class {
      get token() {
        if (!this._token) {
          this._token = new MutableToken();
        }
        return this._token;
      }
      cancel() {
        if (!this._token) {
          this._token = CancellationToken.Cancelled;
        } else {
          this._token.cancel();
        }
      }
      dispose() {
        if (!this._token) {
          this._token = CancellationToken.None;
        } else if (this._token instanceof MutableToken) {
          this._token.dispose();
        }
      }
    };
    exports.CancellationTokenSource = CancellationTokenSource;
  }
});

// node_modules/vscode-jsonrpc/lib/common/sharedArrayCancellation.js
var require_sharedArrayCancellation = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/sharedArrayCancellation.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.SharedArrayReceiverStrategy = exports.SharedArraySenderStrategy = void 0;
    var cancellation_1 = require_cancellation();
    var CancellationState;
    (function(CancellationState2) {
      CancellationState2.Continue = 0;
      CancellationState2.Cancelled = 1;
    })(CancellationState || (CancellationState = {}));
    var SharedArraySenderStrategy = class {
      constructor() {
        this.buffers = /* @__PURE__ */ new Map();
      }
      enableCancellation(request) {
        if (request.id === null) {
          return;
        }
        const buffer = new SharedArrayBuffer(4);
        const data = new Int32Array(buffer, 0, 1);
        data[0] = CancellationState.Continue;
        this.buffers.set(request.id, buffer);
        request.$cancellationData = buffer;
      }
      async sendCancellation(_conn, id) {
        const buffer = this.buffers.get(id);
        if (buffer === void 0) {
          return;
        }
        const data = new Int32Array(buffer, 0, 1);
        Atomics.store(data, 0, CancellationState.Cancelled);
      }
      cleanup(id) {
        this.buffers.delete(id);
      }
      dispose() {
        this.buffers.clear();
      }
    };
    exports.SharedArraySenderStrategy = SharedArraySenderStrategy;
    var SharedArrayBufferCancellationToken = class {
      constructor(buffer) {
        this.data = new Int32Array(buffer, 0, 1);
      }
      get isCancellationRequested() {
        return Atomics.load(this.data, 0) === CancellationState.Cancelled;
      }
      get onCancellationRequested() {
        throw new Error(`Cancellation over SharedArrayBuffer doesn't support cancellation events`);
      }
    };
    var SharedArrayBufferCancellationTokenSource = class {
      constructor(buffer) {
        this.token = new SharedArrayBufferCancellationToken(buffer);
      }
      cancel() {
      }
      dispose() {
      }
    };
    var SharedArrayReceiverStrategy = class {
      constructor() {
        this.kind = "request";
      }
      createCancellationTokenSource(request) {
        const buffer = request.$cancellationData;
        if (buffer === void 0) {
          return new cancellation_1.CancellationTokenSource();
        }
        return new SharedArrayBufferCancellationTokenSource(buffer);
      }
    };
    exports.SharedArrayReceiverStrategy = SharedArrayReceiverStrategy;
  }
});

// node_modules/vscode-jsonrpc/lib/common/semaphore.js
var require_semaphore = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/semaphore.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Semaphore = void 0;
    var ral_1 = require_ral();
    var Semaphore = class {
      constructor(capacity = 1) {
        if (capacity <= 0) {
          throw new Error("Capacity must be greater than 0");
        }
        this._capacity = capacity;
        this._active = 0;
        this._waiting = [];
      }
      lock(thunk) {
        return new Promise((resolve, reject) => {
          this._waiting.push({ thunk, resolve, reject });
          this.runNext();
        });
      }
      get active() {
        return this._active;
      }
      runNext() {
        if (this._waiting.length === 0 || this._active === this._capacity) {
          return;
        }
        (0, ral_1.default)().timer.setImmediate(() => this.doRunNext());
      }
      doRunNext() {
        if (this._waiting.length === 0 || this._active === this._capacity) {
          return;
        }
        const next = this._waiting.shift();
        this._active++;
        if (this._active > this._capacity) {
          throw new Error(`To many thunks active`);
        }
        try {
          const result = next.thunk();
          if (result instanceof Promise) {
            result.then((value) => {
              this._active--;
              next.resolve(value);
              this.runNext();
            }, (err) => {
              this._active--;
              next.reject(err);
              this.runNext();
            });
          } else {
            this._active--;
            next.resolve(result);
            this.runNext();
          }
        } catch (err) {
          this._active--;
          next.reject(err);
          this.runNext();
        }
      }
    };
    exports.Semaphore = Semaphore;
  }
});

// node_modules/vscode-jsonrpc/lib/common/messageReader.js
var require_messageReader = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/messageReader.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ReadableStreamMessageReader = exports.AbstractMessageReader = exports.MessageReader = void 0;
    var ral_1 = require_ral();
    var Is = require_is2();
    var events_1 = require_events();
    var semaphore_1 = require_semaphore();
    var MessageReader;
    (function(MessageReader2) {
      function is(value) {
        let candidate = value;
        return candidate && Is.func(candidate.listen) && Is.func(candidate.dispose) && Is.func(candidate.onError) && Is.func(candidate.onClose) && Is.func(candidate.onPartialMessage);
      }
      MessageReader2.is = is;
    })(MessageReader || (exports.MessageReader = MessageReader = {}));
    var AbstractMessageReader = class {
      constructor() {
        this.errorEmitter = new events_1.Emitter();
        this.closeEmitter = new events_1.Emitter();
        this.partialMessageEmitter = new events_1.Emitter();
      }
      dispose() {
        this.errorEmitter.dispose();
        this.closeEmitter.dispose();
      }
      get onError() {
        return this.errorEmitter.event;
      }
      fireError(error) {
        this.errorEmitter.fire(this.asError(error));
      }
      get onClose() {
        return this.closeEmitter.event;
      }
      fireClose() {
        this.closeEmitter.fire(void 0);
      }
      get onPartialMessage() {
        return this.partialMessageEmitter.event;
      }
      firePartialMessage(info) {
        this.partialMessageEmitter.fire(info);
      }
      asError(error) {
        if (error instanceof Error) {
          return error;
        } else {
          return new Error(`Reader received error. Reason: ${Is.string(error.message) ? error.message : "unknown"}`);
        }
      }
    };
    exports.AbstractMessageReader = AbstractMessageReader;
    var ResolvedMessageReaderOptions;
    (function(ResolvedMessageReaderOptions2) {
      function fromOptions(options) {
        let charset;
        let result;
        let contentDecoder;
        const contentDecoders = /* @__PURE__ */ new Map();
        let contentTypeDecoder;
        const contentTypeDecoders = /* @__PURE__ */ new Map();
        if (options === void 0 || typeof options === "string") {
          charset = options ?? "utf-8";
        } else {
          charset = options.charset ?? "utf-8";
          if (options.contentDecoder !== void 0) {
            contentDecoder = options.contentDecoder;
            contentDecoders.set(contentDecoder.name, contentDecoder);
          }
          if (options.contentDecoders !== void 0) {
            for (const decoder of options.contentDecoders) {
              contentDecoders.set(decoder.name, decoder);
            }
          }
          if (options.contentTypeDecoder !== void 0) {
            contentTypeDecoder = options.contentTypeDecoder;
            contentTypeDecoders.set(contentTypeDecoder.name, contentTypeDecoder);
          }
          if (options.contentTypeDecoders !== void 0) {
            for (const decoder of options.contentTypeDecoders) {
              contentTypeDecoders.set(decoder.name, decoder);
            }
          }
        }
        if (contentTypeDecoder === void 0) {
          contentTypeDecoder = (0, ral_1.default)().applicationJson.decoder;
          contentTypeDecoders.set(contentTypeDecoder.name, contentTypeDecoder);
        }
        return { charset, contentDecoder, contentDecoders, contentTypeDecoder, contentTypeDecoders };
      }
      ResolvedMessageReaderOptions2.fromOptions = fromOptions;
    })(ResolvedMessageReaderOptions || (ResolvedMessageReaderOptions = {}));
    var ReadableStreamMessageReader = class extends AbstractMessageReader {
      constructor(readable, options) {
        super();
        this.readable = readable;
        this.options = ResolvedMessageReaderOptions.fromOptions(options);
        this.buffer = (0, ral_1.default)().messageBuffer.create(this.options.charset);
        this._partialMessageTimeout = 1e4;
        this.nextMessageLength = -1;
        this.messageToken = 0;
        this.readSemaphore = new semaphore_1.Semaphore(1);
      }
      set partialMessageTimeout(timeout) {
        this._partialMessageTimeout = timeout;
      }
      get partialMessageTimeout() {
        return this._partialMessageTimeout;
      }
      listen(callback) {
        this.nextMessageLength = -1;
        this.messageToken = 0;
        this.partialMessageTimer = void 0;
        this.callback = callback;
        const result = this.readable.onData((data) => {
          this.onData(data);
        });
        this.readable.onError((error) => this.fireError(error));
        this.readable.onClose(() => this.fireClose());
        return result;
      }
      onData(data) {
        try {
          this.buffer.append(data);
          while (true) {
            if (this.nextMessageLength === -1) {
              const headers = this.buffer.tryReadHeaders(true);
              if (!headers) {
                return;
              }
              const contentLength = headers.get("content-length");
              if (!contentLength) {
                this.fireError(new Error(`Header must provide a Content-Length property.
${JSON.stringify(Object.fromEntries(headers))}`));
                return;
              }
              const length = parseInt(contentLength);
              if (isNaN(length)) {
                this.fireError(new Error(`Content-Length value must be a number. Got ${contentLength}`));
                return;
              }
              this.nextMessageLength = length;
            }
            const body = this.buffer.tryReadBody(this.nextMessageLength);
            if (body === void 0) {
              this.setPartialMessageTimer();
              return;
            }
            this.clearPartialMessageTimer();
            this.nextMessageLength = -1;
            this.readSemaphore.lock(async () => {
              const bytes = this.options.contentDecoder !== void 0 ? await this.options.contentDecoder.decode(body) : body;
              const message = await this.options.contentTypeDecoder.decode(bytes, this.options);
              this.callback(message);
            }).catch((error) => {
              this.fireError(error);
            });
          }
        } catch (error) {
          this.fireError(error);
        }
      }
      clearPartialMessageTimer() {
        if (this.partialMessageTimer) {
          this.partialMessageTimer.dispose();
          this.partialMessageTimer = void 0;
        }
      }
      setPartialMessageTimer() {
        this.clearPartialMessageTimer();
        if (this._partialMessageTimeout <= 0) {
          return;
        }
        this.partialMessageTimer = (0, ral_1.default)().timer.setTimeout((token, timeout) => {
          this.partialMessageTimer = void 0;
          if (token === this.messageToken) {
            this.firePartialMessage({ messageToken: token, waitingTime: timeout });
            this.setPartialMessageTimer();
          }
        }, this._partialMessageTimeout, this.messageToken, this._partialMessageTimeout);
      }
    };
    exports.ReadableStreamMessageReader = ReadableStreamMessageReader;
  }
});

// node_modules/vscode-jsonrpc/lib/common/messageWriter.js
var require_messageWriter = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/messageWriter.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.WriteableStreamMessageWriter = exports.AbstractMessageWriter = exports.MessageWriter = void 0;
    var ral_1 = require_ral();
    var Is = require_is2();
    var semaphore_1 = require_semaphore();
    var events_1 = require_events();
    var ContentLength = "Content-Length: ";
    var CRLF = "\r\n";
    var MessageWriter;
    (function(MessageWriter2) {
      function is(value) {
        let candidate = value;
        return candidate && Is.func(candidate.dispose) && Is.func(candidate.onClose) && Is.func(candidate.onError) && Is.func(candidate.write);
      }
      MessageWriter2.is = is;
    })(MessageWriter || (exports.MessageWriter = MessageWriter = {}));
    var AbstractMessageWriter = class {
      constructor() {
        this.errorEmitter = new events_1.Emitter();
        this.closeEmitter = new events_1.Emitter();
      }
      dispose() {
        this.errorEmitter.dispose();
        this.closeEmitter.dispose();
      }
      get onError() {
        return this.errorEmitter.event;
      }
      fireError(error, message, count) {
        this.errorEmitter.fire([this.asError(error), message, count]);
      }
      get onClose() {
        return this.closeEmitter.event;
      }
      fireClose() {
        this.closeEmitter.fire(void 0);
      }
      asError(error) {
        if (error instanceof Error) {
          return error;
        } else {
          return new Error(`Writer received error. Reason: ${Is.string(error.message) ? error.message : "unknown"}`);
        }
      }
    };
    exports.AbstractMessageWriter = AbstractMessageWriter;
    var ResolvedMessageWriterOptions;
    (function(ResolvedMessageWriterOptions2) {
      function fromOptions(options) {
        if (options === void 0 || typeof options === "string") {
          return { charset: options ?? "utf-8", contentTypeEncoder: (0, ral_1.default)().applicationJson.encoder };
        } else {
          return { charset: options.charset ?? "utf-8", contentEncoder: options.contentEncoder, contentTypeEncoder: options.contentTypeEncoder ?? (0, ral_1.default)().applicationJson.encoder };
        }
      }
      ResolvedMessageWriterOptions2.fromOptions = fromOptions;
    })(ResolvedMessageWriterOptions || (ResolvedMessageWriterOptions = {}));
    var WriteableStreamMessageWriter = class extends AbstractMessageWriter {
      constructor(writable, options) {
        super();
        this.writable = writable;
        this.options = ResolvedMessageWriterOptions.fromOptions(options);
        this.errorCount = 0;
        this.writeSemaphore = new semaphore_1.Semaphore(1);
        this.writable.onError((error) => this.fireError(error));
        this.writable.onClose(() => this.fireClose());
      }
      async write(msg) {
        return this.writeSemaphore.lock(async () => {
          const payload = this.options.contentTypeEncoder.encode(msg, this.options).then((buffer) => {
            if (this.options.contentEncoder !== void 0) {
              return this.options.contentEncoder.encode(buffer);
            } else {
              return buffer;
            }
          });
          return payload.then((buffer) => {
            const headers = [];
            headers.push(ContentLength, buffer.byteLength.toString(), CRLF);
            headers.push(CRLF);
            return this.doWrite(msg, headers, buffer);
          }, (error) => {
            this.fireError(error);
            throw error;
          });
        });
      }
      async doWrite(msg, headers, data) {
        try {
          await this.writable.write(headers.join(""), "ascii");
          return this.writable.write(data);
        } catch (error) {
          this.handleError(error, msg);
          return Promise.reject(error);
        }
      }
      handleError(error, msg) {
        this.errorCount++;
        this.fireError(error, msg, this.errorCount);
      }
      end() {
        this.writable.end();
      }
    };
    exports.WriteableStreamMessageWriter = WriteableStreamMessageWriter;
  }
});

// node_modules/vscode-jsonrpc/lib/common/messageBuffer.js
var require_messageBuffer = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/messageBuffer.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.AbstractMessageBuffer = void 0;
    var CR = 13;
    var LF = 10;
    var CRLF = "\r\n";
    var AbstractMessageBuffer = class {
      constructor(encoding = "utf-8") {
        this._encoding = encoding;
        this._chunks = [];
        this._totalLength = 0;
      }
      get encoding() {
        return this._encoding;
      }
      append(chunk) {
        const toAppend = typeof chunk === "string" ? this.fromString(chunk, this._encoding) : chunk;
        this._chunks.push(toAppend);
        this._totalLength += toAppend.byteLength;
      }
      tryReadHeaders(lowerCaseKeys = false) {
        if (this._chunks.length === 0) {
          return void 0;
        }
        let state = 0;
        let chunkIndex = 0;
        let offset = 0;
        let chunkBytesRead = 0;
        row: while (chunkIndex < this._chunks.length) {
          const chunk = this._chunks[chunkIndex];
          offset = 0;
          column: while (offset < chunk.length) {
            const value = chunk[offset];
            switch (value) {
              case CR:
                switch (state) {
                  case 0:
                    state = 1;
                    break;
                  case 2:
                    state = 3;
                    break;
                  default:
                    state = 0;
                }
                break;
              case LF:
                switch (state) {
                  case 1:
                    state = 2;
                    break;
                  case 3:
                    state = 4;
                    offset++;
                    break row;
                  default:
                    state = 0;
                }
                break;
              default:
                state = 0;
            }
            offset++;
          }
          chunkBytesRead += chunk.byteLength;
          chunkIndex++;
        }
        if (state !== 4) {
          return void 0;
        }
        const buffer = this._read(chunkBytesRead + offset);
        const result = /* @__PURE__ */ new Map();
        const headers = this.toString(buffer, "ascii").split(CRLF);
        if (headers.length < 2) {
          return result;
        }
        for (let i = 0; i < headers.length - 2; i++) {
          const header = headers[i];
          const index = header.indexOf(":");
          if (index === -1) {
            throw new Error(`Message header must separate key and value using ':'
${header}`);
          }
          const key = header.substr(0, index);
          const value = header.substr(index + 1).trim();
          result.set(lowerCaseKeys ? key.toLowerCase() : key, value);
        }
        return result;
      }
      tryReadBody(length) {
        if (this._totalLength < length) {
          return void 0;
        }
        return this._read(length);
      }
      get numberOfBytes() {
        return this._totalLength;
      }
      _read(byteCount) {
        if (byteCount === 0) {
          return this.emptyBuffer();
        }
        if (byteCount > this._totalLength) {
          throw new Error(`Cannot read so many bytes!`);
        }
        if (this._chunks[0].byteLength === byteCount) {
          const chunk = this._chunks[0];
          this._chunks.shift();
          this._totalLength -= byteCount;
          return this.asNative(chunk);
        }
        if (this._chunks[0].byteLength > byteCount) {
          const chunk = this._chunks[0];
          const result2 = this.asNative(chunk, byteCount);
          this._chunks[0] = chunk.slice(byteCount);
          this._totalLength -= byteCount;
          return result2;
        }
        const result = this.allocNative(byteCount);
        let resultOffset = 0;
        let chunkIndex = 0;
        while (byteCount > 0) {
          const chunk = this._chunks[chunkIndex];
          if (chunk.byteLength > byteCount) {
            const chunkPart = chunk.slice(0, byteCount);
            result.set(chunkPart, resultOffset);
            resultOffset += byteCount;
            this._chunks[chunkIndex] = chunk.slice(byteCount);
            this._totalLength -= byteCount;
            byteCount -= byteCount;
          } else {
            result.set(chunk, resultOffset);
            resultOffset += chunk.byteLength;
            this._chunks.shift();
            this._totalLength -= chunk.byteLength;
            byteCount -= chunk.byteLength;
          }
        }
        return result;
      }
    };
    exports.AbstractMessageBuffer = AbstractMessageBuffer;
  }
});

// node_modules/vscode-jsonrpc/lib/common/connection.js
var require_connection = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/connection.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.createMessageConnection = exports.ConnectionOptions = exports.MessageStrategy = exports.CancellationStrategy = exports.CancellationSenderStrategy = exports.CancellationReceiverStrategy = exports.RequestCancellationReceiverStrategy = exports.IdCancellationReceiverStrategy = exports.ConnectionStrategy = exports.ConnectionError = exports.ConnectionErrors = exports.LogTraceNotification = exports.SetTraceNotification = exports.TraceFormat = exports.TraceValues = exports.Trace = exports.NullLogger = exports.ProgressType = exports.ProgressToken = void 0;
    var ral_1 = require_ral();
    var Is = require_is2();
    var messages_1 = require_messages();
    var linkedMap_1 = require_linkedMap();
    var events_1 = require_events();
    var cancellation_1 = require_cancellation();
    var CancelNotification;
    (function(CancelNotification2) {
      CancelNotification2.type = new messages_1.NotificationType("$/cancelRequest");
    })(CancelNotification || (CancelNotification = {}));
    var ProgressToken;
    (function(ProgressToken2) {
      function is(value) {
        return typeof value === "string" || typeof value === "number";
      }
      ProgressToken2.is = is;
    })(ProgressToken || (exports.ProgressToken = ProgressToken = {}));
    var ProgressNotification;
    (function(ProgressNotification2) {
      ProgressNotification2.type = new messages_1.NotificationType("$/progress");
    })(ProgressNotification || (ProgressNotification = {}));
    var ProgressType = class {
      constructor() {
      }
    };
    exports.ProgressType = ProgressType;
    var StarRequestHandler;
    (function(StarRequestHandler2) {
      function is(value) {
        return Is.func(value);
      }
      StarRequestHandler2.is = is;
    })(StarRequestHandler || (StarRequestHandler = {}));
    exports.NullLogger = Object.freeze({
      error: () => {
      },
      warn: () => {
      },
      info: () => {
      },
      log: () => {
      }
    });
    var Trace;
    (function(Trace2) {
      Trace2[Trace2["Off"] = 0] = "Off";
      Trace2[Trace2["Messages"] = 1] = "Messages";
      Trace2[Trace2["Compact"] = 2] = "Compact";
      Trace2[Trace2["Verbose"] = 3] = "Verbose";
    })(Trace || (exports.Trace = Trace = {}));
    var TraceValues;
    (function(TraceValues2) {
      TraceValues2.Off = "off";
      TraceValues2.Messages = "messages";
      TraceValues2.Compact = "compact";
      TraceValues2.Verbose = "verbose";
    })(TraceValues || (exports.TraceValues = TraceValues = {}));
    (function(Trace2) {
      function fromString(value) {
        if (!Is.string(value)) {
          return Trace2.Off;
        }
        value = value.toLowerCase();
        switch (value) {
          case "off":
            return Trace2.Off;
          case "messages":
            return Trace2.Messages;
          case "compact":
            return Trace2.Compact;
          case "verbose":
            return Trace2.Verbose;
          default:
            return Trace2.Off;
        }
      }
      Trace2.fromString = fromString;
      function toString(value) {
        switch (value) {
          case Trace2.Off:
            return "off";
          case Trace2.Messages:
            return "messages";
          case Trace2.Compact:
            return "compact";
          case Trace2.Verbose:
            return "verbose";
          default:
            return "off";
        }
      }
      Trace2.toString = toString;
    })(Trace || (exports.Trace = Trace = {}));
    var TraceFormat;
    (function(TraceFormat2) {
      TraceFormat2["Text"] = "text";
      TraceFormat2["JSON"] = "json";
    })(TraceFormat || (exports.TraceFormat = TraceFormat = {}));
    (function(TraceFormat2) {
      function fromString(value) {
        if (!Is.string(value)) {
          return TraceFormat2.Text;
        }
        value = value.toLowerCase();
        if (value === "json") {
          return TraceFormat2.JSON;
        } else {
          return TraceFormat2.Text;
        }
      }
      TraceFormat2.fromString = fromString;
    })(TraceFormat || (exports.TraceFormat = TraceFormat = {}));
    var SetTraceNotification;
    (function(SetTraceNotification2) {
      SetTraceNotification2.type = new messages_1.NotificationType("$/setTrace");
    })(SetTraceNotification || (exports.SetTraceNotification = SetTraceNotification = {}));
    var LogTraceNotification;
    (function(LogTraceNotification2) {
      LogTraceNotification2.type = new messages_1.NotificationType("$/logTrace");
    })(LogTraceNotification || (exports.LogTraceNotification = LogTraceNotification = {}));
    var ConnectionErrors;
    (function(ConnectionErrors2) {
      ConnectionErrors2[ConnectionErrors2["Closed"] = 1] = "Closed";
      ConnectionErrors2[ConnectionErrors2["Disposed"] = 2] = "Disposed";
      ConnectionErrors2[ConnectionErrors2["AlreadyListening"] = 3] = "AlreadyListening";
    })(ConnectionErrors || (exports.ConnectionErrors = ConnectionErrors = {}));
    var ConnectionError = class _ConnectionError extends Error {
      constructor(code, message) {
        super(message);
        this.code = code;
        Object.setPrototypeOf(this, _ConnectionError.prototype);
      }
    };
    exports.ConnectionError = ConnectionError;
    var ConnectionStrategy;
    (function(ConnectionStrategy2) {
      function is(value) {
        const candidate = value;
        return candidate && Is.func(candidate.cancelUndispatched);
      }
      ConnectionStrategy2.is = is;
    })(ConnectionStrategy || (exports.ConnectionStrategy = ConnectionStrategy = {}));
    var IdCancellationReceiverStrategy;
    (function(IdCancellationReceiverStrategy2) {
      function is(value) {
        const candidate = value;
        return candidate && (candidate.kind === void 0 || candidate.kind === "id") && Is.func(candidate.createCancellationTokenSource) && (candidate.dispose === void 0 || Is.func(candidate.dispose));
      }
      IdCancellationReceiverStrategy2.is = is;
    })(IdCancellationReceiverStrategy || (exports.IdCancellationReceiverStrategy = IdCancellationReceiverStrategy = {}));
    var RequestCancellationReceiverStrategy;
    (function(RequestCancellationReceiverStrategy2) {
      function is(value) {
        const candidate = value;
        return candidate && candidate.kind === "request" && Is.func(candidate.createCancellationTokenSource) && (candidate.dispose === void 0 || Is.func(candidate.dispose));
      }
      RequestCancellationReceiverStrategy2.is = is;
    })(RequestCancellationReceiverStrategy || (exports.RequestCancellationReceiverStrategy = RequestCancellationReceiverStrategy = {}));
    var CancellationReceiverStrategy;
    (function(CancellationReceiverStrategy2) {
      CancellationReceiverStrategy2.Message = Object.freeze({
        createCancellationTokenSource(_) {
          return new cancellation_1.CancellationTokenSource();
        }
      });
      function is(value) {
        return IdCancellationReceiverStrategy.is(value) || RequestCancellationReceiverStrategy.is(value);
      }
      CancellationReceiverStrategy2.is = is;
    })(CancellationReceiverStrategy || (exports.CancellationReceiverStrategy = CancellationReceiverStrategy = {}));
    var CancellationSenderStrategy;
    (function(CancellationSenderStrategy2) {
      CancellationSenderStrategy2.Message = Object.freeze({
        sendCancellation(conn, id) {
          return conn.sendNotification(CancelNotification.type, { id });
        },
        cleanup(_) {
        }
      });
      function is(value) {
        const candidate = value;
        return candidate && Is.func(candidate.sendCancellation) && Is.func(candidate.cleanup);
      }
      CancellationSenderStrategy2.is = is;
    })(CancellationSenderStrategy || (exports.CancellationSenderStrategy = CancellationSenderStrategy = {}));
    var CancellationStrategy;
    (function(CancellationStrategy2) {
      CancellationStrategy2.Message = Object.freeze({
        receiver: CancellationReceiverStrategy.Message,
        sender: CancellationSenderStrategy.Message
      });
      function is(value) {
        const candidate = value;
        return candidate && CancellationReceiverStrategy.is(candidate.receiver) && CancellationSenderStrategy.is(candidate.sender);
      }
      CancellationStrategy2.is = is;
    })(CancellationStrategy || (exports.CancellationStrategy = CancellationStrategy = {}));
    var MessageStrategy;
    (function(MessageStrategy2) {
      function is(value) {
        const candidate = value;
        return candidate && Is.func(candidate.handleMessage);
      }
      MessageStrategy2.is = is;
    })(MessageStrategy || (exports.MessageStrategy = MessageStrategy = {}));
    var ConnectionOptions;
    (function(ConnectionOptions2) {
      function is(value) {
        const candidate = value;
        return candidate && (CancellationStrategy.is(candidate.cancellationStrategy) || ConnectionStrategy.is(candidate.connectionStrategy) || MessageStrategy.is(candidate.messageStrategy));
      }
      ConnectionOptions2.is = is;
    })(ConnectionOptions || (exports.ConnectionOptions = ConnectionOptions = {}));
    var ConnectionState;
    (function(ConnectionState2) {
      ConnectionState2[ConnectionState2["New"] = 1] = "New";
      ConnectionState2[ConnectionState2["Listening"] = 2] = "Listening";
      ConnectionState2[ConnectionState2["Closed"] = 3] = "Closed";
      ConnectionState2[ConnectionState2["Disposed"] = 4] = "Disposed";
    })(ConnectionState || (ConnectionState = {}));
    function createMessageConnection(messageReader, messageWriter, _logger, options) {
      const logger = _logger !== void 0 ? _logger : exports.NullLogger;
      let sequenceNumber = 0;
      let notificationSequenceNumber = 0;
      let unknownResponseSequenceNumber = 0;
      const version = "2.0";
      let starRequestHandler = void 0;
      const requestHandlers = /* @__PURE__ */ new Map();
      let starNotificationHandler = void 0;
      const notificationHandlers = /* @__PURE__ */ new Map();
      const progressHandlers = /* @__PURE__ */ new Map();
      let timer;
      let messageQueue = new linkedMap_1.LinkedMap();
      let responsePromises = /* @__PURE__ */ new Map();
      let knownCanceledRequests = /* @__PURE__ */ new Set();
      let requestTokens = /* @__PURE__ */ new Map();
      let trace = Trace.Off;
      let traceFormat = TraceFormat.Text;
      let tracer;
      let state = ConnectionState.New;
      const errorEmitter = new events_1.Emitter();
      const closeEmitter = new events_1.Emitter();
      const unhandledNotificationEmitter = new events_1.Emitter();
      const unhandledProgressEmitter = new events_1.Emitter();
      const disposeEmitter = new events_1.Emitter();
      const cancellationStrategy = options && options.cancellationStrategy ? options.cancellationStrategy : CancellationStrategy.Message;
      function createRequestQueueKey(id) {
        if (id === null) {
          throw new Error(`Can't send requests with id null since the response can't be correlated.`);
        }
        return "req-" + id.toString();
      }
      function createResponseQueueKey(id) {
        if (id === null) {
          return "res-unknown-" + (++unknownResponseSequenceNumber).toString();
        } else {
          return "res-" + id.toString();
        }
      }
      function createNotificationQueueKey() {
        return "not-" + (++notificationSequenceNumber).toString();
      }
      function addMessageToQueue(queue, message) {
        if (messages_1.Message.isRequest(message)) {
          queue.set(createRequestQueueKey(message.id), message);
        } else if (messages_1.Message.isResponse(message)) {
          queue.set(createResponseQueueKey(message.id), message);
        } else {
          queue.set(createNotificationQueueKey(), message);
        }
      }
      function cancelUndispatched(_message) {
        return void 0;
      }
      function isListening() {
        return state === ConnectionState.Listening;
      }
      function isClosed() {
        return state === ConnectionState.Closed;
      }
      function isDisposed() {
        return state === ConnectionState.Disposed;
      }
      function closeHandler() {
        if (state === ConnectionState.New || state === ConnectionState.Listening) {
          state = ConnectionState.Closed;
          closeEmitter.fire(void 0);
        }
      }
      function readErrorHandler(error) {
        errorEmitter.fire([error, void 0, void 0]);
      }
      function writeErrorHandler(data) {
        errorEmitter.fire(data);
      }
      messageReader.onClose(closeHandler);
      messageReader.onError(readErrorHandler);
      messageWriter.onClose(closeHandler);
      messageWriter.onError(writeErrorHandler);
      function triggerMessageQueue() {
        if (timer || messageQueue.size === 0) {
          return;
        }
        timer = (0, ral_1.default)().timer.setImmediate(() => {
          timer = void 0;
          processMessageQueue();
        });
      }
      function handleMessage(message) {
        if (messages_1.Message.isRequest(message)) {
          handleRequest(message);
        } else if (messages_1.Message.isNotification(message)) {
          handleNotification(message);
        } else if (messages_1.Message.isResponse(message)) {
          handleResponse(message);
        } else {
          handleInvalidMessage(message);
        }
      }
      function processMessageQueue() {
        if (messageQueue.size === 0) {
          return;
        }
        const message = messageQueue.shift();
        try {
          const messageStrategy = options?.messageStrategy;
          if (MessageStrategy.is(messageStrategy)) {
            messageStrategy.handleMessage(message, handleMessage);
          } else {
            handleMessage(message);
          }
        } finally {
          triggerMessageQueue();
        }
      }
      const callback = (message) => {
        try {
          if (messages_1.Message.isNotification(message) && message.method === CancelNotification.type.method) {
            const cancelId = message.params.id;
            const key = createRequestQueueKey(cancelId);
            const toCancel = messageQueue.get(key);
            if (messages_1.Message.isRequest(toCancel)) {
              const strategy = options?.connectionStrategy;
              const response = strategy && strategy.cancelUndispatched ? strategy.cancelUndispatched(toCancel, cancelUndispatched) : cancelUndispatched(toCancel);
              if (response && (response.error !== void 0 || response.result !== void 0)) {
                messageQueue.delete(key);
                requestTokens.delete(cancelId);
                response.id = toCancel.id;
                traceSendingResponse(response, message.method, Date.now());
                messageWriter.write(response).catch(() => logger.error(`Sending response for canceled message failed.`));
                return;
              }
            }
            const cancellationToken = requestTokens.get(cancelId);
            if (cancellationToken !== void 0) {
              cancellationToken.cancel();
              traceReceivedNotification(message);
              return;
            } else {
              knownCanceledRequests.add(cancelId);
            }
          }
          addMessageToQueue(messageQueue, message);
        } finally {
          triggerMessageQueue();
        }
      };
      function handleRequest(requestMessage) {
        if (isDisposed()) {
          return;
        }
        function reply(resultOrError, method, startTime2) {
          const message = {
            jsonrpc: version,
            id: requestMessage.id
          };
          if (resultOrError instanceof messages_1.ResponseError) {
            message.error = resultOrError.toJson();
          } else {
            message.result = resultOrError === void 0 ? null : resultOrError;
          }
          traceSendingResponse(message, method, startTime2);
          messageWriter.write(message).catch(() => logger.error(`Sending response failed.`));
        }
        function replyError(error, method, startTime2) {
          const message = {
            jsonrpc: version,
            id: requestMessage.id,
            error: error.toJson()
          };
          traceSendingResponse(message, method, startTime2);
          messageWriter.write(message).catch(() => logger.error(`Sending response failed.`));
        }
        function replySuccess(result, method, startTime2) {
          if (result === void 0) {
            result = null;
          }
          const message = {
            jsonrpc: version,
            id: requestMessage.id,
            result
          };
          traceSendingResponse(message, method, startTime2);
          messageWriter.write(message).catch(() => logger.error(`Sending response failed.`));
        }
        traceReceivedRequest(requestMessage);
        const element = requestHandlers.get(requestMessage.method);
        let type;
        let requestHandler;
        if (element) {
          type = element.type;
          requestHandler = element.handler;
        }
        const startTime = Date.now();
        if (requestHandler || starRequestHandler) {
          const tokenKey = requestMessage.id ?? String(Date.now());
          const cancellationSource = IdCancellationReceiverStrategy.is(cancellationStrategy.receiver) ? cancellationStrategy.receiver.createCancellationTokenSource(tokenKey) : cancellationStrategy.receiver.createCancellationTokenSource(requestMessage);
          if (requestMessage.id !== null && knownCanceledRequests.has(requestMessage.id)) {
            cancellationSource.cancel();
          }
          if (requestMessage.id !== null) {
            requestTokens.set(tokenKey, cancellationSource);
          }
          try {
            let handlerResult;
            if (requestHandler) {
              if (requestMessage.params === void 0) {
                if (type !== void 0 && type.numberOfParams !== 0) {
                  replyError(new messages_1.ResponseError(messages_1.ErrorCodes.InvalidParams, `Request ${requestMessage.method} defines ${type.numberOfParams} params but received none.`), requestMessage.method, startTime);
                  return;
                }
                handlerResult = requestHandler(cancellationSource.token);
              } else if (Array.isArray(requestMessage.params)) {
                if (type !== void 0 && type.parameterStructures === messages_1.ParameterStructures.byName) {
                  replyError(new messages_1.ResponseError(messages_1.ErrorCodes.InvalidParams, `Request ${requestMessage.method} defines parameters by name but received parameters by position`), requestMessage.method, startTime);
                  return;
                }
                handlerResult = requestHandler(...requestMessage.params, cancellationSource.token);
              } else {
                if (type !== void 0 && type.parameterStructures === messages_1.ParameterStructures.byPosition) {
                  replyError(new messages_1.ResponseError(messages_1.ErrorCodes.InvalidParams, `Request ${requestMessage.method} defines parameters by position but received parameters by name`), requestMessage.method, startTime);
                  return;
                }
                handlerResult = requestHandler(requestMessage.params, cancellationSource.token);
              }
            } else if (starRequestHandler) {
              handlerResult = starRequestHandler(requestMessage.method, requestMessage.params, cancellationSource.token);
            }
            const promise = handlerResult;
            if (!handlerResult) {
              requestTokens.delete(tokenKey);
              replySuccess(handlerResult, requestMessage.method, startTime);
            } else if (promise.then) {
              promise.then((resultOrError) => {
                requestTokens.delete(tokenKey);
                reply(resultOrError, requestMessage.method, startTime);
              }, (error) => {
                requestTokens.delete(tokenKey);
                if (error instanceof messages_1.ResponseError) {
                  replyError(error, requestMessage.method, startTime);
                } else if (error && Is.string(error.message)) {
                  replyError(new messages_1.ResponseError(messages_1.ErrorCodes.InternalError, `Request ${requestMessage.method} failed with message: ${error.message}`), requestMessage.method, startTime);
                } else {
                  replyError(new messages_1.ResponseError(messages_1.ErrorCodes.InternalError, `Request ${requestMessage.method} failed unexpectedly without providing any details.`), requestMessage.method, startTime);
                }
              });
            } else {
              requestTokens.delete(tokenKey);
              reply(handlerResult, requestMessage.method, startTime);
            }
          } catch (error) {
            requestTokens.delete(tokenKey);
            if (error instanceof messages_1.ResponseError) {
              reply(error, requestMessage.method, startTime);
            } else if (error && Is.string(error.message)) {
              replyError(new messages_1.ResponseError(messages_1.ErrorCodes.InternalError, `Request ${requestMessage.method} failed with message: ${error.message}`), requestMessage.method, startTime);
            } else {
              replyError(new messages_1.ResponseError(messages_1.ErrorCodes.InternalError, `Request ${requestMessage.method} failed unexpectedly without providing any details.`), requestMessage.method, startTime);
            }
          }
        } else {
          replyError(new messages_1.ResponseError(messages_1.ErrorCodes.MethodNotFound, `Unhandled method ${requestMessage.method}`), requestMessage.method, startTime);
        }
      }
      function handleResponse(responseMessage) {
        if (isDisposed()) {
          return;
        }
        if (responseMessage.id === null) {
          if (responseMessage.error) {
            logger.error(`Received response message without id: Error is: 
${JSON.stringify(responseMessage.error, void 0, 4)}`);
          } else {
            logger.error(`Received response message without id. No further error information provided.`);
          }
        } else {
          const key = responseMessage.id;
          const responsePromise = responsePromises.get(key);
          traceReceivedResponse(responseMessage, responsePromise);
          if (responsePromise !== void 0) {
            responsePromises.delete(key);
            try {
              if (responseMessage.error) {
                const error = responseMessage.error;
                responsePromise.reject(new messages_1.ResponseError(error.code, error.message, error.data));
              } else if (responseMessage.result !== void 0) {
                responsePromise.resolve(responseMessage.result);
              } else {
                throw new Error("Should never happen.");
              }
            } catch (error) {
              if (error.message) {
                logger.error(`Response handler '${responsePromise.method}' failed with message: ${error.message}`);
              } else {
                logger.error(`Response handler '${responsePromise.method}' failed unexpectedly.`);
              }
            }
          }
        }
      }
      function handleNotification(message) {
        if (isDisposed()) {
          return;
        }
        let type = void 0;
        let notificationHandler;
        if (message.method === CancelNotification.type.method) {
          const cancelId = message.params.id;
          knownCanceledRequests.delete(cancelId);
          traceReceivedNotification(message);
          return;
        } else {
          const element = notificationHandlers.get(message.method);
          if (element) {
            notificationHandler = element.handler;
            type = element.type;
          }
        }
        if (notificationHandler || starNotificationHandler) {
          try {
            traceReceivedNotification(message);
            if (notificationHandler) {
              if (message.params === void 0) {
                if (type !== void 0) {
                  if (type.numberOfParams !== 0 && type.parameterStructures !== messages_1.ParameterStructures.byName) {
                    logger.error(`Notification ${message.method} defines ${type.numberOfParams} params but received none.`);
                  }
                }
                notificationHandler();
              } else if (Array.isArray(message.params)) {
                const params = message.params;
                if (message.method === ProgressNotification.type.method && params.length === 2 && ProgressToken.is(params[0])) {
                  notificationHandler({ token: params[0], value: params[1] });
                } else {
                  if (type !== void 0) {
                    if (type.parameterStructures === messages_1.ParameterStructures.byName) {
                      logger.error(`Notification ${message.method} defines parameters by name but received parameters by position`);
                    }
                    if (type.numberOfParams !== message.params.length) {
                      logger.error(`Notification ${message.method} defines ${type.numberOfParams} params but received ${params.length} arguments`);
                    }
                  }
                  notificationHandler(...params);
                }
              } else {
                if (type !== void 0 && type.parameterStructures === messages_1.ParameterStructures.byPosition) {
                  logger.error(`Notification ${message.method} defines parameters by position but received parameters by name`);
                }
                notificationHandler(message.params);
              }
            } else if (starNotificationHandler) {
              starNotificationHandler(message.method, message.params);
            }
          } catch (error) {
            if (error.message) {
              logger.error(`Notification handler '${message.method}' failed with message: ${error.message}`);
            } else {
              logger.error(`Notification handler '${message.method}' failed unexpectedly.`);
            }
          }
        } else {
          unhandledNotificationEmitter.fire(message);
        }
      }
      function handleInvalidMessage(message) {
        if (!message) {
          logger.error("Received empty message.");
          return;
        }
        logger.error(`Received message which is neither a response nor a notification message:
${JSON.stringify(message, null, 4)}`);
        const responseMessage = message;
        if (Is.string(responseMessage.id) || Is.number(responseMessage.id)) {
          const key = responseMessage.id;
          const responseHandler = responsePromises.get(key);
          if (responseHandler) {
            responseHandler.reject(new Error("The received response has neither a result nor an error property."));
          }
        }
      }
      function stringifyTrace(params) {
        if (params === void 0 || params === null) {
          return void 0;
        }
        switch (trace) {
          case Trace.Verbose:
            return JSON.stringify(params, null, 4);
          case Trace.Compact:
            return JSON.stringify(params);
          default:
            return void 0;
        }
      }
      function traceSendingRequest(message) {
        if (trace === Trace.Off || !tracer) {
          return;
        }
        if (traceFormat === TraceFormat.Text) {
          let data = void 0;
          if ((trace === Trace.Verbose || trace === Trace.Compact) && message.params) {
            data = `Params: ${stringifyTrace(message.params)}

`;
          }
          tracer.log(`Sending request '${message.method} - (${message.id})'.`, data);
        } else {
          logLSPMessage("send-request", message);
        }
      }
      function traceSendingNotification(message) {
        if (trace === Trace.Off || !tracer) {
          return;
        }
        if (traceFormat === TraceFormat.Text) {
          let data = void 0;
          if (trace === Trace.Verbose || trace === Trace.Compact) {
            if (message.params) {
              data = `Params: ${stringifyTrace(message.params)}

`;
            } else {
              data = "No parameters provided.\n\n";
            }
          }
          tracer.log(`Sending notification '${message.method}'.`, data);
        } else {
          logLSPMessage("send-notification", message);
        }
      }
      function traceSendingResponse(message, method, startTime) {
        if (trace === Trace.Off || !tracer) {
          return;
        }
        if (traceFormat === TraceFormat.Text) {
          let data = void 0;
          if (trace === Trace.Verbose || trace === Trace.Compact) {
            if (message.error && message.error.data) {
              data = `Error data: ${stringifyTrace(message.error.data)}

`;
            } else {
              if (message.result) {
                data = `Result: ${stringifyTrace(message.result)}

`;
              } else if (message.error === void 0) {
                data = "No result returned.\n\n";
              }
            }
          }
          tracer.log(`Sending response '${method} - (${message.id})'. Processing request took ${Date.now() - startTime}ms`, data);
        } else {
          logLSPMessage("send-response", message);
        }
      }
      function traceReceivedRequest(message) {
        if (trace === Trace.Off || !tracer) {
          return;
        }
        if (traceFormat === TraceFormat.Text) {
          let data = void 0;
          if ((trace === Trace.Verbose || trace === Trace.Compact) && message.params) {
            data = `Params: ${stringifyTrace(message.params)}

`;
          }
          tracer.log(`Received request '${message.method} - (${message.id})'.`, data);
        } else {
          logLSPMessage("receive-request", message);
        }
      }
      function traceReceivedNotification(message) {
        if (trace === Trace.Off || !tracer || message.method === LogTraceNotification.type.method) {
          return;
        }
        if (traceFormat === TraceFormat.Text) {
          let data = void 0;
          if (trace === Trace.Verbose || trace === Trace.Compact) {
            if (message.params) {
              data = `Params: ${stringifyTrace(message.params)}

`;
            } else {
              data = "No parameters provided.\n\n";
            }
          }
          tracer.log(`Received notification '${message.method}'.`, data);
        } else {
          logLSPMessage("receive-notification", message);
        }
      }
      function traceReceivedResponse(message, responsePromise) {
        if (trace === Trace.Off || !tracer) {
          return;
        }
        if (traceFormat === TraceFormat.Text) {
          let data = void 0;
          if (trace === Trace.Verbose || trace === Trace.Compact) {
            if (message.error && message.error.data) {
              data = `Error data: ${stringifyTrace(message.error.data)}

`;
            } else {
              if (message.result) {
                data = `Result: ${stringifyTrace(message.result)}

`;
              } else if (message.error === void 0) {
                data = "No result returned.\n\n";
              }
            }
          }
          if (responsePromise) {
            const error = message.error ? ` Request failed: ${message.error.message} (${message.error.code}).` : "";
            tracer.log(`Received response '${responsePromise.method} - (${message.id})' in ${Date.now() - responsePromise.timerStart}ms.${error}`, data);
          } else {
            tracer.log(`Received response ${message.id} without active response promise.`, data);
          }
        } else {
          logLSPMessage("receive-response", message);
        }
      }
      function logLSPMessage(type, message) {
        if (!tracer || trace === Trace.Off) {
          return;
        }
        const lspMessage = {
          isLSPMessage: true,
          type,
          message,
          timestamp: Date.now()
        };
        tracer.log(lspMessage);
      }
      function throwIfClosedOrDisposed() {
        if (isClosed()) {
          throw new ConnectionError(ConnectionErrors.Closed, "Connection is closed.");
        }
        if (isDisposed()) {
          throw new ConnectionError(ConnectionErrors.Disposed, "Connection is disposed.");
        }
      }
      function throwIfListening() {
        if (isListening()) {
          throw new ConnectionError(ConnectionErrors.AlreadyListening, "Connection is already listening");
        }
      }
      function throwIfNotListening() {
        if (!isListening()) {
          throw new Error("Call listen() first.");
        }
      }
      function undefinedToNull(param) {
        if (param === void 0) {
          return null;
        } else {
          return param;
        }
      }
      function nullToUndefined(param) {
        if (param === null) {
          return void 0;
        } else {
          return param;
        }
      }
      function isNamedParam(param) {
        return param !== void 0 && param !== null && !Array.isArray(param) && typeof param === "object";
      }
      function computeSingleParam(parameterStructures, param) {
        switch (parameterStructures) {
          case messages_1.ParameterStructures.auto:
            if (isNamedParam(param)) {
              return nullToUndefined(param);
            } else {
              return [undefinedToNull(param)];
            }
          case messages_1.ParameterStructures.byName:
            if (!isNamedParam(param)) {
              throw new Error(`Received parameters by name but param is not an object literal.`);
            }
            return nullToUndefined(param);
          case messages_1.ParameterStructures.byPosition:
            return [undefinedToNull(param)];
          default:
            throw new Error(`Unknown parameter structure ${parameterStructures.toString()}`);
        }
      }
      function computeMessageParams(type, params) {
        let result;
        const numberOfParams = type.numberOfParams;
        switch (numberOfParams) {
          case 0:
            result = void 0;
            break;
          case 1:
            result = computeSingleParam(type.parameterStructures, params[0]);
            break;
          default:
            result = [];
            for (let i = 0; i < params.length && i < numberOfParams; i++) {
              result.push(undefinedToNull(params[i]));
            }
            if (params.length < numberOfParams) {
              for (let i = params.length; i < numberOfParams; i++) {
                result.push(null);
              }
            }
            break;
        }
        return result;
      }
      const connection2 = {
        sendNotification: (type, ...args) => {
          throwIfClosedOrDisposed();
          let method;
          let messageParams;
          if (Is.string(type)) {
            method = type;
            const first = args[0];
            let paramStart = 0;
            let parameterStructures = messages_1.ParameterStructures.auto;
            if (messages_1.ParameterStructures.is(first)) {
              paramStart = 1;
              parameterStructures = first;
            }
            let paramEnd = args.length;
            const numberOfParams = paramEnd - paramStart;
            switch (numberOfParams) {
              case 0:
                messageParams = void 0;
                break;
              case 1:
                messageParams = computeSingleParam(parameterStructures, args[paramStart]);
                break;
              default:
                if (parameterStructures === messages_1.ParameterStructures.byName) {
                  throw new Error(`Received ${numberOfParams} parameters for 'by Name' notification parameter structure.`);
                }
                messageParams = args.slice(paramStart, paramEnd).map((value) => undefinedToNull(value));
                break;
            }
          } else {
            const params = args;
            method = type.method;
            messageParams = computeMessageParams(type, params);
          }
          const notificationMessage = {
            jsonrpc: version,
            method,
            params: messageParams
          };
          traceSendingNotification(notificationMessage);
          return messageWriter.write(notificationMessage).catch((error) => {
            logger.error(`Sending notification failed.`);
            throw error;
          });
        },
        onNotification: (type, handler) => {
          throwIfClosedOrDisposed();
          let method;
          if (Is.func(type)) {
            starNotificationHandler = type;
          } else if (handler) {
            if (Is.string(type)) {
              method = type;
              notificationHandlers.set(type, { type: void 0, handler });
            } else {
              method = type.method;
              notificationHandlers.set(type.method, { type, handler });
            }
          }
          return {
            dispose: () => {
              if (method !== void 0) {
                notificationHandlers.delete(method);
              } else {
                starNotificationHandler = void 0;
              }
            }
          };
        },
        onProgress: (_type, token, handler) => {
          if (progressHandlers.has(token)) {
            throw new Error(`Progress handler for token ${token} already registered`);
          }
          progressHandlers.set(token, handler);
          return {
            dispose: () => {
              progressHandlers.delete(token);
            }
          };
        },
        sendProgress: (_type, token, value) => {
          return connection2.sendNotification(ProgressNotification.type, { token, value });
        },
        onUnhandledProgress: unhandledProgressEmitter.event,
        sendRequest: (type, ...args) => {
          throwIfClosedOrDisposed();
          throwIfNotListening();
          let method;
          let messageParams;
          let token = void 0;
          if (Is.string(type)) {
            method = type;
            const first = args[0];
            const last = args[args.length - 1];
            let paramStart = 0;
            let parameterStructures = messages_1.ParameterStructures.auto;
            if (messages_1.ParameterStructures.is(first)) {
              paramStart = 1;
              parameterStructures = first;
            }
            let paramEnd = args.length;
            if (cancellation_1.CancellationToken.is(last)) {
              paramEnd = paramEnd - 1;
              token = last;
            }
            const numberOfParams = paramEnd - paramStart;
            switch (numberOfParams) {
              case 0:
                messageParams = void 0;
                break;
              case 1:
                messageParams = computeSingleParam(parameterStructures, args[paramStart]);
                break;
              default:
                if (parameterStructures === messages_1.ParameterStructures.byName) {
                  throw new Error(`Received ${numberOfParams} parameters for 'by Name' request parameter structure.`);
                }
                messageParams = args.slice(paramStart, paramEnd).map((value) => undefinedToNull(value));
                break;
            }
          } else {
            const params = args;
            method = type.method;
            messageParams = computeMessageParams(type, params);
            const numberOfParams = type.numberOfParams;
            token = cancellation_1.CancellationToken.is(params[numberOfParams]) ? params[numberOfParams] : void 0;
          }
          const id = sequenceNumber++;
          let disposable;
          if (token) {
            disposable = token.onCancellationRequested(() => {
              const p = cancellationStrategy.sender.sendCancellation(connection2, id);
              if (p === void 0) {
                logger.log(`Received no promise from cancellation strategy when cancelling id ${id}`);
                return Promise.resolve();
              } else {
                return p.catch(() => {
                  logger.log(`Sending cancellation messages for id ${id} failed`);
                });
              }
            });
          }
          const requestMessage = {
            jsonrpc: version,
            id,
            method,
            params: messageParams
          };
          traceSendingRequest(requestMessage);
          if (typeof cancellationStrategy.sender.enableCancellation === "function") {
            cancellationStrategy.sender.enableCancellation(requestMessage);
          }
          return new Promise(async (resolve, reject) => {
            const resolveWithCleanup = (r) => {
              resolve(r);
              cancellationStrategy.sender.cleanup(id);
              disposable?.dispose();
            };
            const rejectWithCleanup = (r) => {
              reject(r);
              cancellationStrategy.sender.cleanup(id);
              disposable?.dispose();
            };
            const responsePromise = { method, timerStart: Date.now(), resolve: resolveWithCleanup, reject: rejectWithCleanup };
            try {
              await messageWriter.write(requestMessage);
              responsePromises.set(id, responsePromise);
            } catch (error) {
              logger.error(`Sending request failed.`);
              responsePromise.reject(new messages_1.ResponseError(messages_1.ErrorCodes.MessageWriteError, error.message ? error.message : "Unknown reason"));
              throw error;
            }
          });
        },
        onRequest: (type, handler) => {
          throwIfClosedOrDisposed();
          let method = null;
          if (StarRequestHandler.is(type)) {
            method = void 0;
            starRequestHandler = type;
          } else if (Is.string(type)) {
            method = null;
            if (handler !== void 0) {
              method = type;
              requestHandlers.set(type, { handler, type: void 0 });
            }
          } else {
            if (handler !== void 0) {
              method = type.method;
              requestHandlers.set(type.method, { type, handler });
            }
          }
          return {
            dispose: () => {
              if (method === null) {
                return;
              }
              if (method !== void 0) {
                requestHandlers.delete(method);
              } else {
                starRequestHandler = void 0;
              }
            }
          };
        },
        hasPendingResponse: () => {
          return responsePromises.size > 0;
        },
        trace: async (_value, _tracer, sendNotificationOrTraceOptions) => {
          let _sendNotification = false;
          let _traceFormat = TraceFormat.Text;
          if (sendNotificationOrTraceOptions !== void 0) {
            if (Is.boolean(sendNotificationOrTraceOptions)) {
              _sendNotification = sendNotificationOrTraceOptions;
            } else {
              _sendNotification = sendNotificationOrTraceOptions.sendNotification || false;
              _traceFormat = sendNotificationOrTraceOptions.traceFormat || TraceFormat.Text;
            }
          }
          trace = _value;
          traceFormat = _traceFormat;
          if (trace === Trace.Off) {
            tracer = void 0;
          } else {
            tracer = _tracer;
          }
          if (_sendNotification && !isClosed() && !isDisposed()) {
            await connection2.sendNotification(SetTraceNotification.type, { value: Trace.toString(_value) });
          }
        },
        onError: errorEmitter.event,
        onClose: closeEmitter.event,
        onUnhandledNotification: unhandledNotificationEmitter.event,
        onDispose: disposeEmitter.event,
        end: () => {
          messageWriter.end();
        },
        dispose: () => {
          if (isDisposed()) {
            return;
          }
          state = ConnectionState.Disposed;
          disposeEmitter.fire(void 0);
          const error = new messages_1.ResponseError(messages_1.ErrorCodes.PendingResponseRejected, "Pending response rejected since connection got disposed");
          for (const promise of responsePromises.values()) {
            promise.reject(error);
          }
          responsePromises = /* @__PURE__ */ new Map();
          requestTokens = /* @__PURE__ */ new Map();
          knownCanceledRequests = /* @__PURE__ */ new Set();
          messageQueue = new linkedMap_1.LinkedMap();
          if (Is.func(messageWriter.dispose)) {
            messageWriter.dispose();
          }
          if (Is.func(messageReader.dispose)) {
            messageReader.dispose();
          }
        },
        listen: () => {
          throwIfClosedOrDisposed();
          throwIfListening();
          state = ConnectionState.Listening;
          messageReader.listen(callback);
        },
        inspect: () => {
          (0, ral_1.default)().console.log("inspect");
        }
      };
      connection2.onNotification(LogTraceNotification.type, (params) => {
        if (trace === Trace.Off || !tracer) {
          return;
        }
        const verbose = trace === Trace.Verbose || trace === Trace.Compact;
        tracer.log(params.message, verbose ? params.verbose : void 0);
      });
      connection2.onNotification(ProgressNotification.type, (params) => {
        const handler = progressHandlers.get(params.token);
        if (handler) {
          handler(params.value);
        } else {
          unhandledProgressEmitter.fire(params);
        }
      });
      return connection2;
    }
    exports.createMessageConnection = createMessageConnection;
  }
});

// node_modules/vscode-jsonrpc/lib/common/api.js
var require_api = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/api.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ProgressType = exports.ProgressToken = exports.createMessageConnection = exports.NullLogger = exports.ConnectionOptions = exports.ConnectionStrategy = exports.AbstractMessageBuffer = exports.WriteableStreamMessageWriter = exports.AbstractMessageWriter = exports.MessageWriter = exports.ReadableStreamMessageReader = exports.AbstractMessageReader = exports.MessageReader = exports.SharedArrayReceiverStrategy = exports.SharedArraySenderStrategy = exports.CancellationToken = exports.CancellationTokenSource = exports.Emitter = exports.Event = exports.Disposable = exports.LRUCache = exports.Touch = exports.LinkedMap = exports.ParameterStructures = exports.NotificationType9 = exports.NotificationType8 = exports.NotificationType7 = exports.NotificationType6 = exports.NotificationType5 = exports.NotificationType4 = exports.NotificationType3 = exports.NotificationType2 = exports.NotificationType1 = exports.NotificationType0 = exports.NotificationType = exports.ErrorCodes = exports.ResponseError = exports.RequestType9 = exports.RequestType8 = exports.RequestType7 = exports.RequestType6 = exports.RequestType5 = exports.RequestType4 = exports.RequestType3 = exports.RequestType2 = exports.RequestType1 = exports.RequestType0 = exports.RequestType = exports.Message = exports.RAL = void 0;
    exports.MessageStrategy = exports.CancellationStrategy = exports.CancellationSenderStrategy = exports.CancellationReceiverStrategy = exports.ConnectionError = exports.ConnectionErrors = exports.LogTraceNotification = exports.SetTraceNotification = exports.TraceFormat = exports.TraceValues = exports.Trace = void 0;
    var messages_1 = require_messages();
    Object.defineProperty(exports, "Message", { enumerable: true, get: function() {
      return messages_1.Message;
    } });
    Object.defineProperty(exports, "RequestType", { enumerable: true, get: function() {
      return messages_1.RequestType;
    } });
    Object.defineProperty(exports, "RequestType0", { enumerable: true, get: function() {
      return messages_1.RequestType0;
    } });
    Object.defineProperty(exports, "RequestType1", { enumerable: true, get: function() {
      return messages_1.RequestType1;
    } });
    Object.defineProperty(exports, "RequestType2", { enumerable: true, get: function() {
      return messages_1.RequestType2;
    } });
    Object.defineProperty(exports, "RequestType3", { enumerable: true, get: function() {
      return messages_1.RequestType3;
    } });
    Object.defineProperty(exports, "RequestType4", { enumerable: true, get: function() {
      return messages_1.RequestType4;
    } });
    Object.defineProperty(exports, "RequestType5", { enumerable: true, get: function() {
      return messages_1.RequestType5;
    } });
    Object.defineProperty(exports, "RequestType6", { enumerable: true, get: function() {
      return messages_1.RequestType6;
    } });
    Object.defineProperty(exports, "RequestType7", { enumerable: true, get: function() {
      return messages_1.RequestType7;
    } });
    Object.defineProperty(exports, "RequestType8", { enumerable: true, get: function() {
      return messages_1.RequestType8;
    } });
    Object.defineProperty(exports, "RequestType9", { enumerable: true, get: function() {
      return messages_1.RequestType9;
    } });
    Object.defineProperty(exports, "ResponseError", { enumerable: true, get: function() {
      return messages_1.ResponseError;
    } });
    Object.defineProperty(exports, "ErrorCodes", { enumerable: true, get: function() {
      return messages_1.ErrorCodes;
    } });
    Object.defineProperty(exports, "NotificationType", { enumerable: true, get: function() {
      return messages_1.NotificationType;
    } });
    Object.defineProperty(exports, "NotificationType0", { enumerable: true, get: function() {
      return messages_1.NotificationType0;
    } });
    Object.defineProperty(exports, "NotificationType1", { enumerable: true, get: function() {
      return messages_1.NotificationType1;
    } });
    Object.defineProperty(exports, "NotificationType2", { enumerable: true, get: function() {
      return messages_1.NotificationType2;
    } });
    Object.defineProperty(exports, "NotificationType3", { enumerable: true, get: function() {
      return messages_1.NotificationType3;
    } });
    Object.defineProperty(exports, "NotificationType4", { enumerable: true, get: function() {
      return messages_1.NotificationType4;
    } });
    Object.defineProperty(exports, "NotificationType5", { enumerable: true, get: function() {
      return messages_1.NotificationType5;
    } });
    Object.defineProperty(exports, "NotificationType6", { enumerable: true, get: function() {
      return messages_1.NotificationType6;
    } });
    Object.defineProperty(exports, "NotificationType7", { enumerable: true, get: function() {
      return messages_1.NotificationType7;
    } });
    Object.defineProperty(exports, "NotificationType8", { enumerable: true, get: function() {
      return messages_1.NotificationType8;
    } });
    Object.defineProperty(exports, "NotificationType9", { enumerable: true, get: function() {
      return messages_1.NotificationType9;
    } });
    Object.defineProperty(exports, "ParameterStructures", { enumerable: true, get: function() {
      return messages_1.ParameterStructures;
    } });
    var linkedMap_1 = require_linkedMap();
    Object.defineProperty(exports, "LinkedMap", { enumerable: true, get: function() {
      return linkedMap_1.LinkedMap;
    } });
    Object.defineProperty(exports, "LRUCache", { enumerable: true, get: function() {
      return linkedMap_1.LRUCache;
    } });
    Object.defineProperty(exports, "Touch", { enumerable: true, get: function() {
      return linkedMap_1.Touch;
    } });
    var disposable_1 = require_disposable();
    Object.defineProperty(exports, "Disposable", { enumerable: true, get: function() {
      return disposable_1.Disposable;
    } });
    var events_1 = require_events();
    Object.defineProperty(exports, "Event", { enumerable: true, get: function() {
      return events_1.Event;
    } });
    Object.defineProperty(exports, "Emitter", { enumerable: true, get: function() {
      return events_1.Emitter;
    } });
    var cancellation_1 = require_cancellation();
    Object.defineProperty(exports, "CancellationTokenSource", { enumerable: true, get: function() {
      return cancellation_1.CancellationTokenSource;
    } });
    Object.defineProperty(exports, "CancellationToken", { enumerable: true, get: function() {
      return cancellation_1.CancellationToken;
    } });
    var sharedArrayCancellation_1 = require_sharedArrayCancellation();
    Object.defineProperty(exports, "SharedArraySenderStrategy", { enumerable: true, get: function() {
      return sharedArrayCancellation_1.SharedArraySenderStrategy;
    } });
    Object.defineProperty(exports, "SharedArrayReceiverStrategy", { enumerable: true, get: function() {
      return sharedArrayCancellation_1.SharedArrayReceiverStrategy;
    } });
    var messageReader_1 = require_messageReader();
    Object.defineProperty(exports, "MessageReader", { enumerable: true, get: function() {
      return messageReader_1.MessageReader;
    } });
    Object.defineProperty(exports, "AbstractMessageReader", { enumerable: true, get: function() {
      return messageReader_1.AbstractMessageReader;
    } });
    Object.defineProperty(exports, "ReadableStreamMessageReader", { enumerable: true, get: function() {
      return messageReader_1.ReadableStreamMessageReader;
    } });
    var messageWriter_1 = require_messageWriter();
    Object.defineProperty(exports, "MessageWriter", { enumerable: true, get: function() {
      return messageWriter_1.MessageWriter;
    } });
    Object.defineProperty(exports, "AbstractMessageWriter", { enumerable: true, get: function() {
      return messageWriter_1.AbstractMessageWriter;
    } });
    Object.defineProperty(exports, "WriteableStreamMessageWriter", { enumerable: true, get: function() {
      return messageWriter_1.WriteableStreamMessageWriter;
    } });
    var messageBuffer_1 = require_messageBuffer();
    Object.defineProperty(exports, "AbstractMessageBuffer", { enumerable: true, get: function() {
      return messageBuffer_1.AbstractMessageBuffer;
    } });
    var connection_1 = require_connection();
    Object.defineProperty(exports, "ConnectionStrategy", { enumerable: true, get: function() {
      return connection_1.ConnectionStrategy;
    } });
    Object.defineProperty(exports, "ConnectionOptions", { enumerable: true, get: function() {
      return connection_1.ConnectionOptions;
    } });
    Object.defineProperty(exports, "NullLogger", { enumerable: true, get: function() {
      return connection_1.NullLogger;
    } });
    Object.defineProperty(exports, "createMessageConnection", { enumerable: true, get: function() {
      return connection_1.createMessageConnection;
    } });
    Object.defineProperty(exports, "ProgressToken", { enumerable: true, get: function() {
      return connection_1.ProgressToken;
    } });
    Object.defineProperty(exports, "ProgressType", { enumerable: true, get: function() {
      return connection_1.ProgressType;
    } });
    Object.defineProperty(exports, "Trace", { enumerable: true, get: function() {
      return connection_1.Trace;
    } });
    Object.defineProperty(exports, "TraceValues", { enumerable: true, get: function() {
      return connection_1.TraceValues;
    } });
    Object.defineProperty(exports, "TraceFormat", { enumerable: true, get: function() {
      return connection_1.TraceFormat;
    } });
    Object.defineProperty(exports, "SetTraceNotification", { enumerable: true, get: function() {
      return connection_1.SetTraceNotification;
    } });
    Object.defineProperty(exports, "LogTraceNotification", { enumerable: true, get: function() {
      return connection_1.LogTraceNotification;
    } });
    Object.defineProperty(exports, "ConnectionErrors", { enumerable: true, get: function() {
      return connection_1.ConnectionErrors;
    } });
    Object.defineProperty(exports, "ConnectionError", { enumerable: true, get: function() {
      return connection_1.ConnectionError;
    } });
    Object.defineProperty(exports, "CancellationReceiverStrategy", { enumerable: true, get: function() {
      return connection_1.CancellationReceiverStrategy;
    } });
    Object.defineProperty(exports, "CancellationSenderStrategy", { enumerable: true, get: function() {
      return connection_1.CancellationSenderStrategy;
    } });
    Object.defineProperty(exports, "CancellationStrategy", { enumerable: true, get: function() {
      return connection_1.CancellationStrategy;
    } });
    Object.defineProperty(exports, "MessageStrategy", { enumerable: true, get: function() {
      return connection_1.MessageStrategy;
    } });
    var ral_1 = require_ral();
    exports.RAL = ral_1.default;
  }
});

// node_modules/vscode-jsonrpc/lib/node/ril.js
var require_ril = __commonJS({
  "node_modules/vscode-jsonrpc/lib/node/ril.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var util_1 = __require("util");
    var api_1 = require_api();
    var MessageBuffer = class _MessageBuffer extends api_1.AbstractMessageBuffer {
      constructor(encoding = "utf-8") {
        super(encoding);
      }
      emptyBuffer() {
        return _MessageBuffer.emptyBuffer;
      }
      fromString(value, encoding) {
        return Buffer.from(value, encoding);
      }
      toString(value, encoding) {
        if (value instanceof Buffer) {
          return value.toString(encoding);
        } else {
          return new util_1.TextDecoder(encoding).decode(value);
        }
      }
      asNative(buffer, length) {
        if (length === void 0) {
          return buffer instanceof Buffer ? buffer : Buffer.from(buffer);
        } else {
          return buffer instanceof Buffer ? buffer.slice(0, length) : Buffer.from(buffer, 0, length);
        }
      }
      allocNative(length) {
        return Buffer.allocUnsafe(length);
      }
    };
    MessageBuffer.emptyBuffer = Buffer.allocUnsafe(0);
    var ReadableStreamWrapper = class {
      constructor(stream) {
        this.stream = stream;
      }
      onClose(listener) {
        this.stream.on("close", listener);
        return api_1.Disposable.create(() => this.stream.off("close", listener));
      }
      onError(listener) {
        this.stream.on("error", listener);
        return api_1.Disposable.create(() => this.stream.off("error", listener));
      }
      onEnd(listener) {
        this.stream.on("end", listener);
        return api_1.Disposable.create(() => this.stream.off("end", listener));
      }
      onData(listener) {
        this.stream.on("data", listener);
        return api_1.Disposable.create(() => this.stream.off("data", listener));
      }
    };
    var WritableStreamWrapper = class {
      constructor(stream) {
        this.stream = stream;
      }
      onClose(listener) {
        this.stream.on("close", listener);
        return api_1.Disposable.create(() => this.stream.off("close", listener));
      }
      onError(listener) {
        this.stream.on("error", listener);
        return api_1.Disposable.create(() => this.stream.off("error", listener));
      }
      onEnd(listener) {
        this.stream.on("end", listener);
        return api_1.Disposable.create(() => this.stream.off("end", listener));
      }
      write(data, encoding) {
        return new Promise((resolve, reject) => {
          const callback = (error) => {
            if (error === void 0 || error === null) {
              resolve();
            } else {
              reject(error);
            }
          };
          if (typeof data === "string") {
            this.stream.write(data, encoding, callback);
          } else {
            this.stream.write(data, callback);
          }
        });
      }
      end() {
        this.stream.end();
      }
    };
    var _ril = Object.freeze({
      messageBuffer: Object.freeze({
        create: (encoding) => new MessageBuffer(encoding)
      }),
      applicationJson: Object.freeze({
        encoder: Object.freeze({
          name: "application/json",
          encode: (msg, options) => {
            try {
              return Promise.resolve(Buffer.from(JSON.stringify(msg, void 0, 0), options.charset));
            } catch (err) {
              return Promise.reject(err);
            }
          }
        }),
        decoder: Object.freeze({
          name: "application/json",
          decode: (buffer, options) => {
            try {
              if (buffer instanceof Buffer) {
                return Promise.resolve(JSON.parse(buffer.toString(options.charset)));
              } else {
                return Promise.resolve(JSON.parse(new util_1.TextDecoder(options.charset).decode(buffer)));
              }
            } catch (err) {
              return Promise.reject(err);
            }
          }
        })
      }),
      stream: Object.freeze({
        asReadableStream: (stream) => new ReadableStreamWrapper(stream),
        asWritableStream: (stream) => new WritableStreamWrapper(stream)
      }),
      console,
      timer: Object.freeze({
        setTimeout(callback, ms, ...args) {
          const handle = setTimeout(callback, ms, ...args);
          return { dispose: () => clearTimeout(handle) };
        },
        setImmediate(callback, ...args) {
          const handle = setImmediate(callback, ...args);
          return { dispose: () => clearImmediate(handle) };
        },
        setInterval(callback, ms, ...args) {
          const handle = setInterval(callback, ms, ...args);
          return { dispose: () => clearInterval(handle) };
        }
      })
    });
    function RIL() {
      return _ril;
    }
    (function(RIL2) {
      function install() {
        api_1.RAL.install(_ril);
      }
      RIL2.install = install;
    })(RIL || (RIL = {}));
    exports.default = RIL;
  }
});

// node_modules/vscode-jsonrpc/lib/node/main.js
var require_main = __commonJS({
  "node_modules/vscode-jsonrpc/lib/node/main.js"(exports) {
    "use strict";
    var __createBinding = exports && exports.__createBinding || (Object.create ? (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      var desc = Object.getOwnPropertyDescriptor(m, k);
      if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function() {
          return m[k];
        } };
      }
      Object.defineProperty(o, k2, desc);
    }) : (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o[k2] = m[k];
    }));
    var __exportStar = exports && exports.__exportStar || function(m, exports2) {
      for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports2, p)) __createBinding(exports2, m, p);
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.createMessageConnection = exports.createServerSocketTransport = exports.createClientSocketTransport = exports.createServerPipeTransport = exports.createClientPipeTransport = exports.generateRandomPipeName = exports.StreamMessageWriter = exports.StreamMessageReader = exports.SocketMessageWriter = exports.SocketMessageReader = exports.PortMessageWriter = exports.PortMessageReader = exports.IPCMessageWriter = exports.IPCMessageReader = void 0;
    var ril_1 = require_ril();
    ril_1.default.install();
    var path5 = __require("path");
    var os = __require("os");
    var crypto_1 = __require("crypto");
    var net_1 = __require("net");
    var api_1 = require_api();
    __exportStar(require_api(), exports);
    var IPCMessageReader = class extends api_1.AbstractMessageReader {
      constructor(process2) {
        super();
        this.process = process2;
        let eventEmitter = this.process;
        eventEmitter.on("error", (error) => this.fireError(error));
        eventEmitter.on("close", () => this.fireClose());
      }
      listen(callback) {
        this.process.on("message", callback);
        return api_1.Disposable.create(() => this.process.off("message", callback));
      }
    };
    exports.IPCMessageReader = IPCMessageReader;
    var IPCMessageWriter = class extends api_1.AbstractMessageWriter {
      constructor(process2) {
        super();
        this.process = process2;
        this.errorCount = 0;
        const eventEmitter = this.process;
        eventEmitter.on("error", (error) => this.fireError(error));
        eventEmitter.on("close", () => this.fireClose);
      }
      write(msg) {
        try {
          if (typeof this.process.send === "function") {
            this.process.send(msg, void 0, void 0, (error) => {
              if (error) {
                this.errorCount++;
                this.handleError(error, msg);
              } else {
                this.errorCount = 0;
              }
            });
          }
          return Promise.resolve();
        } catch (error) {
          this.handleError(error, msg);
          return Promise.reject(error);
        }
      }
      handleError(error, msg) {
        this.errorCount++;
        this.fireError(error, msg, this.errorCount);
      }
      end() {
      }
    };
    exports.IPCMessageWriter = IPCMessageWriter;
    var PortMessageReader = class extends api_1.AbstractMessageReader {
      constructor(port) {
        super();
        this.onData = new api_1.Emitter();
        port.on("close", () => this.fireClose);
        port.on("error", (error) => this.fireError(error));
        port.on("message", (message) => {
          this.onData.fire(message);
        });
      }
      listen(callback) {
        return this.onData.event(callback);
      }
    };
    exports.PortMessageReader = PortMessageReader;
    var PortMessageWriter = class extends api_1.AbstractMessageWriter {
      constructor(port) {
        super();
        this.port = port;
        this.errorCount = 0;
        port.on("close", () => this.fireClose());
        port.on("error", (error) => this.fireError(error));
      }
      write(msg) {
        try {
          this.port.postMessage(msg);
          return Promise.resolve();
        } catch (error) {
          this.handleError(error, msg);
          return Promise.reject(error);
        }
      }
      handleError(error, msg) {
        this.errorCount++;
        this.fireError(error, msg, this.errorCount);
      }
      end() {
      }
    };
    exports.PortMessageWriter = PortMessageWriter;
    var SocketMessageReader = class extends api_1.ReadableStreamMessageReader {
      constructor(socket, encoding = "utf-8") {
        super((0, ril_1.default)().stream.asReadableStream(socket), encoding);
      }
    };
    exports.SocketMessageReader = SocketMessageReader;
    var SocketMessageWriter = class extends api_1.WriteableStreamMessageWriter {
      constructor(socket, options) {
        super((0, ril_1.default)().stream.asWritableStream(socket), options);
        this.socket = socket;
      }
      dispose() {
        super.dispose();
        this.socket.destroy();
      }
    };
    exports.SocketMessageWriter = SocketMessageWriter;
    var StreamMessageReader = class extends api_1.ReadableStreamMessageReader {
      constructor(readable, encoding) {
        super((0, ril_1.default)().stream.asReadableStream(readable), encoding);
      }
    };
    exports.StreamMessageReader = StreamMessageReader;
    var StreamMessageWriter = class extends api_1.WriteableStreamMessageWriter {
      constructor(writable, options) {
        super((0, ril_1.default)().stream.asWritableStream(writable), options);
      }
    };
    exports.StreamMessageWriter = StreamMessageWriter;
    var XDG_RUNTIME_DIR = process.env["XDG_RUNTIME_DIR"];
    var safeIpcPathLengths = /* @__PURE__ */ new Map([
      ["linux", 107],
      ["darwin", 103]
    ]);
    function generateRandomPipeName() {
      const randomSuffix = (0, crypto_1.randomBytes)(21).toString("hex");
      if (process.platform === "win32") {
        return `\\\\.\\pipe\\vscode-jsonrpc-${randomSuffix}-sock`;
      }
      let result;
      if (XDG_RUNTIME_DIR) {
        result = path5.join(XDG_RUNTIME_DIR, `vscode-ipc-${randomSuffix}.sock`);
      } else {
        result = path5.join(os.tmpdir(), `vscode-${randomSuffix}.sock`);
      }
      const limit = safeIpcPathLengths.get(process.platform);
      if (limit !== void 0 && result.length > limit) {
        (0, ril_1.default)().console.warn(`WARNING: IPC handle "${result}" is longer than ${limit} characters.`);
      }
      return result;
    }
    exports.generateRandomPipeName = generateRandomPipeName;
    function createClientPipeTransport(pipeName, encoding = "utf-8") {
      let connectResolve;
      const connected = new Promise((resolve, _reject) => {
        connectResolve = resolve;
      });
      return new Promise((resolve, reject) => {
        let server = (0, net_1.createServer)((socket) => {
          server.close();
          connectResolve([
            new SocketMessageReader(socket, encoding),
            new SocketMessageWriter(socket, encoding)
          ]);
        });
        server.on("error", reject);
        server.listen(pipeName, () => {
          server.removeListener("error", reject);
          resolve({
            onConnected: () => {
              return connected;
            }
          });
        });
      });
    }
    exports.createClientPipeTransport = createClientPipeTransport;
    function createServerPipeTransport(pipeName, encoding = "utf-8") {
      const socket = (0, net_1.createConnection)(pipeName);
      return [
        new SocketMessageReader(socket, encoding),
        new SocketMessageWriter(socket, encoding)
      ];
    }
    exports.createServerPipeTransport = createServerPipeTransport;
    function createClientSocketTransport(port, encoding = "utf-8") {
      let connectResolve;
      const connected = new Promise((resolve, _reject) => {
        connectResolve = resolve;
      });
      return new Promise((resolve, reject) => {
        const server = (0, net_1.createServer)((socket) => {
          server.close();
          connectResolve([
            new SocketMessageReader(socket, encoding),
            new SocketMessageWriter(socket, encoding)
          ]);
        });
        server.on("error", reject);
        server.listen(port, "127.0.0.1", () => {
          server.removeListener("error", reject);
          resolve({
            onConnected: () => {
              return connected;
            }
          });
        });
      });
    }
    exports.createClientSocketTransport = createClientSocketTransport;
    function createServerSocketTransport(port, encoding = "utf-8") {
      const socket = (0, net_1.createConnection)(port, "127.0.0.1");
      return [
        new SocketMessageReader(socket, encoding),
        new SocketMessageWriter(socket, encoding)
      ];
    }
    exports.createServerSocketTransport = createServerSocketTransport;
    function isReadableStream(value) {
      const candidate = value;
      return candidate.read !== void 0 && candidate.addListener !== void 0;
    }
    function isWritableStream(value) {
      const candidate = value;
      return candidate.write !== void 0 && candidate.addListener !== void 0;
    }
    function createMessageConnection(input, output, logger, options) {
      if (!logger) {
        logger = api_1.NullLogger;
      }
      const reader = isReadableStream(input) ? new StreamMessageReader(input) : input;
      const writer = isWritableStream(output) ? new StreamMessageWriter(output) : output;
      if (api_1.ConnectionStrategy.is(options)) {
        options = { connectionStrategy: options };
      }
      return (0, api_1.createMessageConnection)(reader, writer, logger, options);
    }
    exports.createMessageConnection = createMessageConnection;
  }
});

// node_modules/vscode-jsonrpc/node.js
var require_node = __commonJS({
  "node_modules/vscode-jsonrpc/node.js"(exports, module) {
    "use strict";
    module.exports = require_main();
  }
});

// node_modules/vscode-languageserver-types/lib/umd/main.js
var require_main2 = __commonJS({
  "node_modules/vscode-languageserver-types/lib/umd/main.js"(exports, module) {
    (function(factory) {
      if (typeof module === "object" && typeof module.exports === "object") {
        var v = factory(__require, exports);
        if (v !== void 0) module.exports = v;
      } else if (typeof define === "function" && define.amd) {
        define(["require", "exports"], factory);
      }
    })(function(require2, exports2) {
      "use strict";
      Object.defineProperty(exports2, "__esModule", { value: true });
      exports2.TextDocument = exports2.EOL = exports2.WorkspaceFolder = exports2.InlineCompletionContext = exports2.SelectedCompletionInfo = exports2.InlineCompletionTriggerKind = exports2.InlineCompletionList = exports2.InlineCompletionItem = exports2.StringValue = exports2.InlayHint = exports2.InlayHintLabelPart = exports2.InlayHintKind = exports2.InlineValueContext = exports2.InlineValueEvaluatableExpression = exports2.InlineValueVariableLookup = exports2.InlineValueText = exports2.SemanticTokens = exports2.SemanticTokenModifiers = exports2.SemanticTokenTypes = exports2.SelectionRange = exports2.DocumentLink = exports2.FormattingOptions = exports2.CodeLens = exports2.CodeAction = exports2.CodeActionContext = exports2.CodeActionTriggerKind = exports2.CodeActionKind = exports2.DocumentSymbol = exports2.WorkspaceSymbol = exports2.SymbolInformation = exports2.SymbolTag = exports2.SymbolKind = exports2.DocumentHighlight = exports2.DocumentHighlightKind = exports2.SignatureInformation = exports2.ParameterInformation = exports2.Hover = exports2.MarkedString = exports2.CompletionList = exports2.CompletionItem = exports2.CompletionItemLabelDetails = exports2.InsertTextMode = exports2.InsertReplaceEdit = exports2.CompletionItemTag = exports2.InsertTextFormat = exports2.CompletionItemKind = exports2.MarkupContent = exports2.MarkupKind = exports2.TextDocumentItem = exports2.OptionalVersionedTextDocumentIdentifier = exports2.VersionedTextDocumentIdentifier = exports2.TextDocumentIdentifier = exports2.WorkspaceChange = exports2.WorkspaceEdit = exports2.DeleteFile = exports2.RenameFile = exports2.CreateFile = exports2.TextDocumentEdit = exports2.AnnotatedTextEdit = exports2.ChangeAnnotationIdentifier = exports2.ChangeAnnotation = exports2.TextEdit = exports2.Command = exports2.Diagnostic = exports2.CodeDescription = exports2.DiagnosticTag = exports2.DiagnosticSeverity = exports2.DiagnosticRelatedInformation = exports2.FoldingRange = exports2.FoldingRangeKind = exports2.ColorPresentation = exports2.ColorInformation = exports2.Color = exports2.LocationLink = exports2.Location = exports2.Range = exports2.Position = exports2.uinteger = exports2.integer = exports2.URI = exports2.DocumentUri = void 0;
      var DocumentUri;
      (function(DocumentUri2) {
        function is(value) {
          return typeof value === "string";
        }
        DocumentUri2.is = is;
      })(DocumentUri || (exports2.DocumentUri = DocumentUri = {}));
      var URI2;
      (function(URI3) {
        function is(value) {
          return typeof value === "string";
        }
        URI3.is = is;
      })(URI2 || (exports2.URI = URI2 = {}));
      var integer;
      (function(integer2) {
        integer2.MIN_VALUE = -2147483648;
        integer2.MAX_VALUE = 2147483647;
        function is(value) {
          return typeof value === "number" && integer2.MIN_VALUE <= value && value <= integer2.MAX_VALUE;
        }
        integer2.is = is;
      })(integer || (exports2.integer = integer = {}));
      var uinteger;
      (function(uinteger2) {
        uinteger2.MIN_VALUE = 0;
        uinteger2.MAX_VALUE = 2147483647;
        function is(value) {
          return typeof value === "number" && uinteger2.MIN_VALUE <= value && value <= uinteger2.MAX_VALUE;
        }
        uinteger2.is = is;
      })(uinteger || (exports2.uinteger = uinteger = {}));
      var Position;
      (function(Position2) {
        function create(line, character) {
          if (line === Number.MAX_VALUE) {
            line = uinteger.MAX_VALUE;
          }
          if (character === Number.MAX_VALUE) {
            character = uinteger.MAX_VALUE;
          }
          return { line, character };
        }
        Position2.create = create;
        function is(value) {
          var candidate = value;
          return Is.objectLiteral(candidate) && Is.uinteger(candidate.line) && Is.uinteger(candidate.character);
        }
        Position2.is = is;
      })(Position || (exports2.Position = Position = {}));
      var Range2;
      (function(Range3) {
        function create(one, two, three, four) {
          if (Is.uinteger(one) && Is.uinteger(two) && Is.uinteger(three) && Is.uinteger(four)) {
            return { start: Position.create(one, two), end: Position.create(three, four) };
          } else if (Position.is(one) && Position.is(two)) {
            return { start: one, end: two };
          } else {
            throw new Error("Range#create called with invalid arguments[".concat(one, ", ").concat(two, ", ").concat(three, ", ").concat(four, "]"));
          }
        }
        Range3.create = create;
        function is(value) {
          var candidate = value;
          return Is.objectLiteral(candidate) && Position.is(candidate.start) && Position.is(candidate.end);
        }
        Range3.is = is;
      })(Range2 || (exports2.Range = Range2 = {}));
      var Location2;
      (function(Location3) {
        function create(uri, range) {
          return { uri, range };
        }
        Location3.create = create;
        function is(value) {
          var candidate = value;
          return Is.objectLiteral(candidate) && Range2.is(candidate.range) && (Is.string(candidate.uri) || Is.undefined(candidate.uri));
        }
        Location3.is = is;
      })(Location2 || (exports2.Location = Location2 = {}));
      var LocationLink;
      (function(LocationLink2) {
        function create(targetUri, targetRange, targetSelectionRange, originSelectionRange) {
          return { targetUri, targetRange, targetSelectionRange, originSelectionRange };
        }
        LocationLink2.create = create;
        function is(value) {
          var candidate = value;
          return Is.objectLiteral(candidate) && Range2.is(candidate.targetRange) && Is.string(candidate.targetUri) && Range2.is(candidate.targetSelectionRange) && (Range2.is(candidate.originSelectionRange) || Is.undefined(candidate.originSelectionRange));
        }
        LocationLink2.is = is;
      })(LocationLink || (exports2.LocationLink = LocationLink = {}));
      var Color;
      (function(Color2) {
        function create(red, green, blue, alpha) {
          return {
            red,
            green,
            blue,
            alpha
          };
        }
        Color2.create = create;
        function is(value) {
          var candidate = value;
          return Is.objectLiteral(candidate) && Is.numberRange(candidate.red, 0, 1) && Is.numberRange(candidate.green, 0, 1) && Is.numberRange(candidate.blue, 0, 1) && Is.numberRange(candidate.alpha, 0, 1);
        }
        Color2.is = is;
      })(Color || (exports2.Color = Color = {}));
      var ColorInformation;
      (function(ColorInformation2) {
        function create(range, color) {
          return {
            range,
            color
          };
        }
        ColorInformation2.create = create;
        function is(value) {
          var candidate = value;
          return Is.objectLiteral(candidate) && Range2.is(candidate.range) && Color.is(candidate.color);
        }
        ColorInformation2.is = is;
      })(ColorInformation || (exports2.ColorInformation = ColorInformation = {}));
      var ColorPresentation;
      (function(ColorPresentation2) {
        function create(label, textEdit, additionalTextEdits) {
          return {
            label,
            textEdit,
            additionalTextEdits
          };
        }
        ColorPresentation2.create = create;
        function is(value) {
          var candidate = value;
          return Is.objectLiteral(candidate) && Is.string(candidate.label) && (Is.undefined(candidate.textEdit) || TextEdit2.is(candidate)) && (Is.undefined(candidate.additionalTextEdits) || Is.typedArray(candidate.additionalTextEdits, TextEdit2.is));
        }
        ColorPresentation2.is = is;
      })(ColorPresentation || (exports2.ColorPresentation = ColorPresentation = {}));
      var FoldingRangeKind2;
      (function(FoldingRangeKind3) {
        FoldingRangeKind3.Comment = "comment";
        FoldingRangeKind3.Imports = "imports";
        FoldingRangeKind3.Region = "region";
      })(FoldingRangeKind2 || (exports2.FoldingRangeKind = FoldingRangeKind2 = {}));
      var FoldingRange2;
      (function(FoldingRange3) {
        function create(startLine, endLine, startCharacter, endCharacter, kind, collapsedText) {
          var result = {
            startLine,
            endLine
          };
          if (Is.defined(startCharacter)) {
            result.startCharacter = startCharacter;
          }
          if (Is.defined(endCharacter)) {
            result.endCharacter = endCharacter;
          }
          if (Is.defined(kind)) {
            result.kind = kind;
          }
          if (Is.defined(collapsedText)) {
            result.collapsedText = collapsedText;
          }
          return result;
        }
        FoldingRange3.create = create;
        function is(value) {
          var candidate = value;
          return Is.objectLiteral(candidate) && Is.uinteger(candidate.startLine) && Is.uinteger(candidate.startLine) && (Is.undefined(candidate.startCharacter) || Is.uinteger(candidate.startCharacter)) && (Is.undefined(candidate.endCharacter) || Is.uinteger(candidate.endCharacter)) && (Is.undefined(candidate.kind) || Is.string(candidate.kind));
        }
        FoldingRange3.is = is;
      })(FoldingRange2 || (exports2.FoldingRange = FoldingRange2 = {}));
      var DiagnosticRelatedInformation;
      (function(DiagnosticRelatedInformation2) {
        function create(location, message) {
          return {
            location,
            message
          };
        }
        DiagnosticRelatedInformation2.create = create;
        function is(value) {
          var candidate = value;
          return Is.defined(candidate) && Location2.is(candidate.location) && Is.string(candidate.message);
        }
        DiagnosticRelatedInformation2.is = is;
      })(DiagnosticRelatedInformation || (exports2.DiagnosticRelatedInformation = DiagnosticRelatedInformation = {}));
      var DiagnosticSeverity;
      (function(DiagnosticSeverity2) {
        DiagnosticSeverity2.Error = 1;
        DiagnosticSeverity2.Warning = 2;
        DiagnosticSeverity2.Information = 3;
        DiagnosticSeverity2.Hint = 4;
      })(DiagnosticSeverity || (exports2.DiagnosticSeverity = DiagnosticSeverity = {}));
      var DiagnosticTag;
      (function(DiagnosticTag2) {
        DiagnosticTag2.Unnecessary = 1;
        DiagnosticTag2.Deprecated = 2;
      })(DiagnosticTag || (exports2.DiagnosticTag = DiagnosticTag = {}));
      var CodeDescription;
      (function(CodeDescription2) {
        function is(value) {
          var candidate = value;
          return Is.objectLiteral(candidate) && Is.string(candidate.href);
        }
        CodeDescription2.is = is;
      })(CodeDescription || (exports2.CodeDescription = CodeDescription = {}));
      var Diagnostic;
      (function(Diagnostic2) {
        function create(range, message, severity, code, source, relatedInformation) {
          var result = { range, message };
          if (Is.defined(severity)) {
            result.severity = severity;
          }
          if (Is.defined(code)) {
            result.code = code;
          }
          if (Is.defined(source)) {
            result.source = source;
          }
          if (Is.defined(relatedInformation)) {
            result.relatedInformation = relatedInformation;
          }
          return result;
        }
        Diagnostic2.create = create;
        function is(value) {
          var _a;
          var candidate = value;
          return Is.defined(candidate) && Range2.is(candidate.range) && Is.string(candidate.message) && (Is.number(candidate.severity) || Is.undefined(candidate.severity)) && (Is.integer(candidate.code) || Is.string(candidate.code) || Is.undefined(candidate.code)) && (Is.undefined(candidate.codeDescription) || Is.string((_a = candidate.codeDescription) === null || _a === void 0 ? void 0 : _a.href)) && (Is.string(candidate.source) || Is.undefined(candidate.source)) && (Is.undefined(candidate.relatedInformation) || Is.typedArray(candidate.relatedInformation, DiagnosticRelatedInformation.is));
        }
        Diagnostic2.is = is;
      })(Diagnostic || (exports2.Diagnostic = Diagnostic = {}));
      var Command;
      (function(Command2) {
        function create(title, command) {
          var args = [];
          for (var _i = 2; _i < arguments.length; _i++) {
            args[_i - 2] = arguments[_i];
          }
          var result = { title, command };
          if (Is.defined(args) && args.length > 0) {
            result.arguments = args;
          }
          return result;
        }
        Command2.create = create;
        function is(value) {
          var candidate = value;
          return Is.defined(candidate) && Is.string(candidate.title) && Is.string(candidate.command);
        }
        Command2.is = is;
      })(Command || (exports2.Command = Command = {}));
      var TextEdit2;
      (function(TextEdit3) {
        function replace(range, newText) {
          return { range, newText };
        }
        TextEdit3.replace = replace;
        function insert(position, newText) {
          return { range: { start: position, end: position }, newText };
        }
        TextEdit3.insert = insert;
        function del(range) {
          return { range, newText: "" };
        }
        TextEdit3.del = del;
        function is(value) {
          var candidate = value;
          return Is.objectLiteral(candidate) && Is.string(candidate.newText) && Range2.is(candidate.range);
        }
        TextEdit3.is = is;
      })(TextEdit2 || (exports2.TextEdit = TextEdit2 = {}));
      var ChangeAnnotation;
      (function(ChangeAnnotation2) {
        function create(label, needsConfirmation, description) {
          var result = { label };
          if (needsConfirmation !== void 0) {
            result.needsConfirmation = needsConfirmation;
          }
          if (description !== void 0) {
            result.description = description;
          }
          return result;
        }
        ChangeAnnotation2.create = create;
        function is(value) {
          var candidate = value;
          return Is.objectLiteral(candidate) && Is.string(candidate.label) && (Is.boolean(candidate.needsConfirmation) || candidate.needsConfirmation === void 0) && (Is.string(candidate.description) || candidate.description === void 0);
        }
        ChangeAnnotation2.is = is;
      })(ChangeAnnotation || (exports2.ChangeAnnotation = ChangeAnnotation = {}));
      var ChangeAnnotationIdentifier;
      (function(ChangeAnnotationIdentifier2) {
        function is(value) {
          var candidate = value;
          return Is.string(candidate);
        }
        ChangeAnnotationIdentifier2.is = is;
      })(ChangeAnnotationIdentifier || (exports2.ChangeAnnotationIdentifier = ChangeAnnotationIdentifier = {}));
      var AnnotatedTextEdit;
      (function(AnnotatedTextEdit2) {
        function replace(range, newText, annotation) {
          return { range, newText, annotationId: annotation };
        }
        AnnotatedTextEdit2.replace = replace;
        function insert(position, newText, annotation) {
          return { range: { start: position, end: position }, newText, annotationId: annotation };
        }
        AnnotatedTextEdit2.insert = insert;
        function del(range, annotation) {
          return { range, newText: "", annotationId: annotation };
        }
        AnnotatedTextEdit2.del = del;
        function is(value) {
          var candidate = value;
          return TextEdit2.is(candidate) && (ChangeAnnotation.is(candidate.annotationId) || ChangeAnnotationIdentifier.is(candidate.annotationId));
        }
        AnnotatedTextEdit2.is = is;
      })(AnnotatedTextEdit || (exports2.AnnotatedTextEdit = AnnotatedTextEdit = {}));
      var TextDocumentEdit;
      (function(TextDocumentEdit2) {
        function create(textDocument, edits) {
          return { textDocument, edits };
        }
        TextDocumentEdit2.create = create;
        function is(value) {
          var candidate = value;
          return Is.defined(candidate) && OptionalVersionedTextDocumentIdentifier.is(candidate.textDocument) && Array.isArray(candidate.edits);
        }
        TextDocumentEdit2.is = is;
      })(TextDocumentEdit || (exports2.TextDocumentEdit = TextDocumentEdit = {}));
      var CreateFile;
      (function(CreateFile2) {
        function create(uri, options, annotation) {
          var result = {
            kind: "create",
            uri
          };
          if (options !== void 0 && (options.overwrite !== void 0 || options.ignoreIfExists !== void 0)) {
            result.options = options;
          }
          if (annotation !== void 0) {
            result.annotationId = annotation;
          }
          return result;
        }
        CreateFile2.create = create;
        function is(value) {
          var candidate = value;
          return candidate && candidate.kind === "create" && Is.string(candidate.uri) && (candidate.options === void 0 || (candidate.options.overwrite === void 0 || Is.boolean(candidate.options.overwrite)) && (candidate.options.ignoreIfExists === void 0 || Is.boolean(candidate.options.ignoreIfExists))) && (candidate.annotationId === void 0 || ChangeAnnotationIdentifier.is(candidate.annotationId));
        }
        CreateFile2.is = is;
      })(CreateFile || (exports2.CreateFile = CreateFile = {}));
      var RenameFile;
      (function(RenameFile2) {
        function create(oldUri, newUri, options, annotation) {
          var result = {
            kind: "rename",
            oldUri,
            newUri
          };
          if (options !== void 0 && (options.overwrite !== void 0 || options.ignoreIfExists !== void 0)) {
            result.options = options;
          }
          if (annotation !== void 0) {
            result.annotationId = annotation;
          }
          return result;
        }
        RenameFile2.create = create;
        function is(value) {
          var candidate = value;
          return candidate && candidate.kind === "rename" && Is.string(candidate.oldUri) && Is.string(candidate.newUri) && (candidate.options === void 0 || (candidate.options.overwrite === void 0 || Is.boolean(candidate.options.overwrite)) && (candidate.options.ignoreIfExists === void 0 || Is.boolean(candidate.options.ignoreIfExists))) && (candidate.annotationId === void 0 || ChangeAnnotationIdentifier.is(candidate.annotationId));
        }
        RenameFile2.is = is;
      })(RenameFile || (exports2.RenameFile = RenameFile = {}));
      var DeleteFile;
      (function(DeleteFile2) {
        function create(uri, options, annotation) {
          var result = {
            kind: "delete",
            uri
          };
          if (options !== void 0 && (options.recursive !== void 0 || options.ignoreIfNotExists !== void 0)) {
            result.options = options;
          }
          if (annotation !== void 0) {
            result.annotationId = annotation;
          }
          return result;
        }
        DeleteFile2.create = create;
        function is(value) {
          var candidate = value;
          return candidate && candidate.kind === "delete" && Is.string(candidate.uri) && (candidate.options === void 0 || (candidate.options.recursive === void 0 || Is.boolean(candidate.options.recursive)) && (candidate.options.ignoreIfNotExists === void 0 || Is.boolean(candidate.options.ignoreIfNotExists))) && (candidate.annotationId === void 0 || ChangeAnnotationIdentifier.is(candidate.annotationId));
        }
        DeleteFile2.is = is;
      })(DeleteFile || (exports2.DeleteFile = DeleteFile = {}));
      var WorkspaceEdit2;
      (function(WorkspaceEdit3) {
        function is(value) {
          var candidate = value;
          return candidate && (candidate.changes !== void 0 || candidate.documentChanges !== void 0) && (candidate.documentChanges === void 0 || candidate.documentChanges.every(function(change) {
            if (Is.string(change.kind)) {
              return CreateFile.is(change) || RenameFile.is(change) || DeleteFile.is(change);
            } else {
              return TextDocumentEdit.is(change);
            }
          }));
        }
        WorkspaceEdit3.is = is;
      })(WorkspaceEdit2 || (exports2.WorkspaceEdit = WorkspaceEdit2 = {}));
      var TextEditChangeImpl = (
        /** @class */
        (function() {
          function TextEditChangeImpl2(edits, changeAnnotations) {
            this.edits = edits;
            this.changeAnnotations = changeAnnotations;
          }
          TextEditChangeImpl2.prototype.insert = function(position, newText, annotation) {
            var edit;
            var id;
            if (annotation === void 0) {
              edit = TextEdit2.insert(position, newText);
            } else if (ChangeAnnotationIdentifier.is(annotation)) {
              id = annotation;
              edit = AnnotatedTextEdit.insert(position, newText, annotation);
            } else {
              this.assertChangeAnnotations(this.changeAnnotations);
              id = this.changeAnnotations.manage(annotation);
              edit = AnnotatedTextEdit.insert(position, newText, id);
            }
            this.edits.push(edit);
            if (id !== void 0) {
              return id;
            }
          };
          TextEditChangeImpl2.prototype.replace = function(range, newText, annotation) {
            var edit;
            var id;
            if (annotation === void 0) {
              edit = TextEdit2.replace(range, newText);
            } else if (ChangeAnnotationIdentifier.is(annotation)) {
              id = annotation;
              edit = AnnotatedTextEdit.replace(range, newText, annotation);
            } else {
              this.assertChangeAnnotations(this.changeAnnotations);
              id = this.changeAnnotations.manage(annotation);
              edit = AnnotatedTextEdit.replace(range, newText, id);
            }
            this.edits.push(edit);
            if (id !== void 0) {
              return id;
            }
          };
          TextEditChangeImpl2.prototype.delete = function(range, annotation) {
            var edit;
            var id;
            if (annotation === void 0) {
              edit = TextEdit2.del(range);
            } else if (ChangeAnnotationIdentifier.is(annotation)) {
              id = annotation;
              edit = AnnotatedTextEdit.del(range, annotation);
            } else {
              this.assertChangeAnnotations(this.changeAnnotations);
              id = this.changeAnnotations.manage(annotation);
              edit = AnnotatedTextEdit.del(range, id);
            }
            this.edits.push(edit);
            if (id !== void 0) {
              return id;
            }
          };
          TextEditChangeImpl2.prototype.add = function(edit) {
            this.edits.push(edit);
          };
          TextEditChangeImpl2.prototype.all = function() {
            return this.edits;
          };
          TextEditChangeImpl2.prototype.clear = function() {
            this.edits.splice(0, this.edits.length);
          };
          TextEditChangeImpl2.prototype.assertChangeAnnotations = function(value) {
            if (value === void 0) {
              throw new Error("Text edit change is not configured to manage change annotations.");
            }
          };
          return TextEditChangeImpl2;
        })()
      );
      var ChangeAnnotations = (
        /** @class */
        (function() {
          function ChangeAnnotations2(annotations) {
            this._annotations = annotations === void 0 ? /* @__PURE__ */ Object.create(null) : annotations;
            this._counter = 0;
            this._size = 0;
          }
          ChangeAnnotations2.prototype.all = function() {
            return this._annotations;
          };
          Object.defineProperty(ChangeAnnotations2.prototype, "size", {
            get: function() {
              return this._size;
            },
            enumerable: false,
            configurable: true
          });
          ChangeAnnotations2.prototype.manage = function(idOrAnnotation, annotation) {
            var id;
            if (ChangeAnnotationIdentifier.is(idOrAnnotation)) {
              id = idOrAnnotation;
            } else {
              id = this.nextId();
              annotation = idOrAnnotation;
            }
            if (this._annotations[id] !== void 0) {
              throw new Error("Id ".concat(id, " is already in use."));
            }
            if (annotation === void 0) {
              throw new Error("No annotation provided for id ".concat(id));
            }
            this._annotations[id] = annotation;
            this._size++;
            return id;
          };
          ChangeAnnotations2.prototype.nextId = function() {
            this._counter++;
            return this._counter.toString();
          };
          return ChangeAnnotations2;
        })()
      );
      var WorkspaceChange = (
        /** @class */
        (function() {
          function WorkspaceChange2(workspaceEdit) {
            var _this = this;
            this._textEditChanges = /* @__PURE__ */ Object.create(null);
            if (workspaceEdit !== void 0) {
              this._workspaceEdit = workspaceEdit;
              if (workspaceEdit.documentChanges) {
                this._changeAnnotations = new ChangeAnnotations(workspaceEdit.changeAnnotations);
                workspaceEdit.changeAnnotations = this._changeAnnotations.all();
                workspaceEdit.documentChanges.forEach(function(change) {
                  if (TextDocumentEdit.is(change)) {
                    var textEditChange = new TextEditChangeImpl(change.edits, _this._changeAnnotations);
                    _this._textEditChanges[change.textDocument.uri] = textEditChange;
                  }
                });
              } else if (workspaceEdit.changes) {
                Object.keys(workspaceEdit.changes).forEach(function(key) {
                  var textEditChange = new TextEditChangeImpl(workspaceEdit.changes[key]);
                  _this._textEditChanges[key] = textEditChange;
                });
              }
            } else {
              this._workspaceEdit = {};
            }
          }
          Object.defineProperty(WorkspaceChange2.prototype, "edit", {
            /**
             * Returns the underlying {@link WorkspaceEdit} literal
             * use to be returned from a workspace edit operation like rename.
             */
            get: function() {
              this.initDocumentChanges();
              if (this._changeAnnotations !== void 0) {
                if (this._changeAnnotations.size === 0) {
                  this._workspaceEdit.changeAnnotations = void 0;
                } else {
                  this._workspaceEdit.changeAnnotations = this._changeAnnotations.all();
                }
              }
              return this._workspaceEdit;
            },
            enumerable: false,
            configurable: true
          });
          WorkspaceChange2.prototype.getTextEditChange = function(key) {
            if (OptionalVersionedTextDocumentIdentifier.is(key)) {
              this.initDocumentChanges();
              if (this._workspaceEdit.documentChanges === void 0) {
                throw new Error("Workspace edit is not configured for document changes.");
              }
              var textDocument = { uri: key.uri, version: key.version };
              var result = this._textEditChanges[textDocument.uri];
              if (!result) {
                var edits = [];
                var textDocumentEdit = {
                  textDocument,
                  edits
                };
                this._workspaceEdit.documentChanges.push(textDocumentEdit);
                result = new TextEditChangeImpl(edits, this._changeAnnotations);
                this._textEditChanges[textDocument.uri] = result;
              }
              return result;
            } else {
              this.initChanges();
              if (this._workspaceEdit.changes === void 0) {
                throw new Error("Workspace edit is not configured for normal text edit changes.");
              }
              var result = this._textEditChanges[key];
              if (!result) {
                var edits = [];
                this._workspaceEdit.changes[key] = edits;
                result = new TextEditChangeImpl(edits);
                this._textEditChanges[key] = result;
              }
              return result;
            }
          };
          WorkspaceChange2.prototype.initDocumentChanges = function() {
            if (this._workspaceEdit.documentChanges === void 0 && this._workspaceEdit.changes === void 0) {
              this._changeAnnotations = new ChangeAnnotations();
              this._workspaceEdit.documentChanges = [];
              this._workspaceEdit.changeAnnotations = this._changeAnnotations.all();
            }
          };
          WorkspaceChange2.prototype.initChanges = function() {
            if (this._workspaceEdit.documentChanges === void 0 && this._workspaceEdit.changes === void 0) {
              this._workspaceEdit.changes = /* @__PURE__ */ Object.create(null);
            }
          };
          WorkspaceChange2.prototype.createFile = function(uri, optionsOrAnnotation, options) {
            this.initDocumentChanges();
            if (this._workspaceEdit.documentChanges === void 0) {
              throw new Error("Workspace edit is not configured for document changes.");
            }
            var annotation;
            if (ChangeAnnotation.is(optionsOrAnnotation) || ChangeAnnotationIdentifier.is(optionsOrAnnotation)) {
              annotation = optionsOrAnnotation;
            } else {
              options = optionsOrAnnotation;
            }
            var operation;
            var id;
            if (annotation === void 0) {
              operation = CreateFile.create(uri, options);
            } else {
              id = ChangeAnnotationIdentifier.is(annotation) ? annotation : this._changeAnnotations.manage(annotation);
              operation = CreateFile.create(uri, options, id);
            }
            this._workspaceEdit.documentChanges.push(operation);
            if (id !== void 0) {
              return id;
            }
          };
          WorkspaceChange2.prototype.renameFile = function(oldUri, newUri, optionsOrAnnotation, options) {
            this.initDocumentChanges();
            if (this._workspaceEdit.documentChanges === void 0) {
              throw new Error("Workspace edit is not configured for document changes.");
            }
            var annotation;
            if (ChangeAnnotation.is(optionsOrAnnotation) || ChangeAnnotationIdentifier.is(optionsOrAnnotation)) {
              annotation = optionsOrAnnotation;
            } else {
              options = optionsOrAnnotation;
            }
            var operation;
            var id;
            if (annotation === void 0) {
              operation = RenameFile.create(oldUri, newUri, options);
            } else {
              id = ChangeAnnotationIdentifier.is(annotation) ? annotation : this._changeAnnotations.manage(annotation);
              operation = RenameFile.create(oldUri, newUri, options, id);
            }
            this._workspaceEdit.documentChanges.push(operation);
            if (id !== void 0) {
              return id;
            }
          };
          WorkspaceChange2.prototype.deleteFile = function(uri, optionsOrAnnotation, options) {
            this.initDocumentChanges();
            if (this._workspaceEdit.documentChanges === void 0) {
              throw new Error("Workspace edit is not configured for document changes.");
            }
            var annotation;
            if (ChangeAnnotation.is(optionsOrAnnotation) || ChangeAnnotationIdentifier.is(optionsOrAnnotation)) {
              annotation = optionsOrAnnotation;
            } else {
              options = optionsOrAnnotation;
            }
            var operation;
            var id;
            if (annotation === void 0) {
              operation = DeleteFile.create(uri, options);
            } else {
              id = ChangeAnnotationIdentifier.is(annotation) ? annotation : this._changeAnnotations.manage(annotation);
              operation = DeleteFile.create(uri, options, id);
            }
            this._workspaceEdit.documentChanges.push(operation);
            if (id !== void 0) {
              return id;
            }
          };
          return WorkspaceChange2;
        })()
      );
      exports2.WorkspaceChange = WorkspaceChange;
      var TextDocumentIdentifier;
      (function(TextDocumentIdentifier2) {
        function create(uri) {
          return { uri };
        }
        TextDocumentIdentifier2.create = create;
        function is(value) {
          var candidate = value;
          return Is.defined(candidate) && Is.string(candidate.uri);
        }
        TextDocumentIdentifier2.is = is;
      })(TextDocumentIdentifier || (exports2.TextDocumentIdentifier = TextDocumentIdentifier = {}));
      var VersionedTextDocumentIdentifier;
      (function(VersionedTextDocumentIdentifier2) {
        function create(uri, version) {
          return { uri, version };
        }
        VersionedTextDocumentIdentifier2.create = create;
        function is(value) {
          var candidate = value;
          return Is.defined(candidate) && Is.string(candidate.uri) && Is.integer(candidate.version);
        }
        VersionedTextDocumentIdentifier2.is = is;
      })(VersionedTextDocumentIdentifier || (exports2.VersionedTextDocumentIdentifier = VersionedTextDocumentIdentifier = {}));
      var OptionalVersionedTextDocumentIdentifier;
      (function(OptionalVersionedTextDocumentIdentifier2) {
        function create(uri, version) {
          return { uri, version };
        }
        OptionalVersionedTextDocumentIdentifier2.create = create;
        function is(value) {
          var candidate = value;
          return Is.defined(candidate) && Is.string(candidate.uri) && (candidate.version === null || Is.integer(candidate.version));
        }
        OptionalVersionedTextDocumentIdentifier2.is = is;
      })(OptionalVersionedTextDocumentIdentifier || (exports2.OptionalVersionedTextDocumentIdentifier = OptionalVersionedTextDocumentIdentifier = {}));
      var TextDocumentItem;
      (function(TextDocumentItem2) {
        function create(uri, languageId, version, text) {
          return { uri, languageId, version, text };
        }
        TextDocumentItem2.create = create;
        function is(value) {
          var candidate = value;
          return Is.defined(candidate) && Is.string(candidate.uri) && Is.string(candidate.languageId) && Is.integer(candidate.version) && Is.string(candidate.text);
        }
        TextDocumentItem2.is = is;
      })(TextDocumentItem || (exports2.TextDocumentItem = TextDocumentItem = {}));
      var MarkupKind;
      (function(MarkupKind2) {
        MarkupKind2.PlainText = "plaintext";
        MarkupKind2.Markdown = "markdown";
        function is(value) {
          var candidate = value;
          return candidate === MarkupKind2.PlainText || candidate === MarkupKind2.Markdown;
        }
        MarkupKind2.is = is;
      })(MarkupKind || (exports2.MarkupKind = MarkupKind = {}));
      var MarkupContent;
      (function(MarkupContent2) {
        function is(value) {
          var candidate = value;
          return Is.objectLiteral(value) && MarkupKind.is(candidate.kind) && Is.string(candidate.value);
        }
        MarkupContent2.is = is;
      })(MarkupContent || (exports2.MarkupContent = MarkupContent = {}));
      var CompletionItemKind2;
      (function(CompletionItemKind3) {
        CompletionItemKind3.Text = 1;
        CompletionItemKind3.Method = 2;
        CompletionItemKind3.Function = 3;
        CompletionItemKind3.Constructor = 4;
        CompletionItemKind3.Field = 5;
        CompletionItemKind3.Variable = 6;
        CompletionItemKind3.Class = 7;
        CompletionItemKind3.Interface = 8;
        CompletionItemKind3.Module = 9;
        CompletionItemKind3.Property = 10;
        CompletionItemKind3.Unit = 11;
        CompletionItemKind3.Value = 12;
        CompletionItemKind3.Enum = 13;
        CompletionItemKind3.Keyword = 14;
        CompletionItemKind3.Snippet = 15;
        CompletionItemKind3.Color = 16;
        CompletionItemKind3.File = 17;
        CompletionItemKind3.Reference = 18;
        CompletionItemKind3.Folder = 19;
        CompletionItemKind3.EnumMember = 20;
        CompletionItemKind3.Constant = 21;
        CompletionItemKind3.Struct = 22;
        CompletionItemKind3.Event = 23;
        CompletionItemKind3.Operator = 24;
        CompletionItemKind3.TypeParameter = 25;
      })(CompletionItemKind2 || (exports2.CompletionItemKind = CompletionItemKind2 = {}));
      var InsertTextFormat;
      (function(InsertTextFormat2) {
        InsertTextFormat2.PlainText = 1;
        InsertTextFormat2.Snippet = 2;
      })(InsertTextFormat || (exports2.InsertTextFormat = InsertTextFormat = {}));
      var CompletionItemTag;
      (function(CompletionItemTag2) {
        CompletionItemTag2.Deprecated = 1;
      })(CompletionItemTag || (exports2.CompletionItemTag = CompletionItemTag = {}));
      var InsertReplaceEdit;
      (function(InsertReplaceEdit2) {
        function create(newText, insert, replace) {
          return { newText, insert, replace };
        }
        InsertReplaceEdit2.create = create;
        function is(value) {
          var candidate = value;
          return candidate && Is.string(candidate.newText) && Range2.is(candidate.insert) && Range2.is(candidate.replace);
        }
        InsertReplaceEdit2.is = is;
      })(InsertReplaceEdit || (exports2.InsertReplaceEdit = InsertReplaceEdit = {}));
      var InsertTextMode;
      (function(InsertTextMode2) {
        InsertTextMode2.asIs = 1;
        InsertTextMode2.adjustIndentation = 2;
      })(InsertTextMode || (exports2.InsertTextMode = InsertTextMode = {}));
      var CompletionItemLabelDetails;
      (function(CompletionItemLabelDetails2) {
        function is(value) {
          var candidate = value;
          return candidate && (Is.string(candidate.detail) || candidate.detail === void 0) && (Is.string(candidate.description) || candidate.description === void 0);
        }
        CompletionItemLabelDetails2.is = is;
      })(CompletionItemLabelDetails || (exports2.CompletionItemLabelDetails = CompletionItemLabelDetails = {}));
      var CompletionItem2;
      (function(CompletionItem3) {
        function create(label) {
          return { label };
        }
        CompletionItem3.create = create;
      })(CompletionItem2 || (exports2.CompletionItem = CompletionItem2 = {}));
      var CompletionList;
      (function(CompletionList2) {
        function create(items, isIncomplete) {
          return { items: items ? items : [], isIncomplete: !!isIncomplete };
        }
        CompletionList2.create = create;
      })(CompletionList || (exports2.CompletionList = CompletionList = {}));
      var MarkedString;
      (function(MarkedString2) {
        function fromPlainText(plainText) {
          return plainText.replace(/[\\`*_{}[\]()#+\-.!]/g, "\\$&");
        }
        MarkedString2.fromPlainText = fromPlainText;
        function is(value) {
          var candidate = value;
          return Is.string(candidate) || Is.objectLiteral(candidate) && Is.string(candidate.language) && Is.string(candidate.value);
        }
        MarkedString2.is = is;
      })(MarkedString || (exports2.MarkedString = MarkedString = {}));
      var Hover;
      (function(Hover2) {
        function is(value) {
          var candidate = value;
          return !!candidate && Is.objectLiteral(candidate) && (MarkupContent.is(candidate.contents) || MarkedString.is(candidate.contents) || Is.typedArray(candidate.contents, MarkedString.is)) && (value.range === void 0 || Range2.is(value.range));
        }
        Hover2.is = is;
      })(Hover || (exports2.Hover = Hover = {}));
      var ParameterInformation2;
      (function(ParameterInformation3) {
        function create(label, documentation) {
          return documentation ? { label, documentation } : { label };
        }
        ParameterInformation3.create = create;
      })(ParameterInformation2 || (exports2.ParameterInformation = ParameterInformation2 = {}));
      var SignatureInformation2;
      (function(SignatureInformation3) {
        function create(label, documentation) {
          var parameters = [];
          for (var _i = 2; _i < arguments.length; _i++) {
            parameters[_i - 2] = arguments[_i];
          }
          var result = { label };
          if (Is.defined(documentation)) {
            result.documentation = documentation;
          }
          if (Is.defined(parameters)) {
            result.parameters = parameters;
          } else {
            result.parameters = [];
          }
          return result;
        }
        SignatureInformation3.create = create;
      })(SignatureInformation2 || (exports2.SignatureInformation = SignatureInformation2 = {}));
      var DocumentHighlightKind2;
      (function(DocumentHighlightKind3) {
        DocumentHighlightKind3.Text = 1;
        DocumentHighlightKind3.Read = 2;
        DocumentHighlightKind3.Write = 3;
      })(DocumentHighlightKind2 || (exports2.DocumentHighlightKind = DocumentHighlightKind2 = {}));
      var DocumentHighlight2;
      (function(DocumentHighlight3) {
        function create(range, kind) {
          var result = { range };
          if (Is.number(kind)) {
            result.kind = kind;
          }
          return result;
        }
        DocumentHighlight3.create = create;
      })(DocumentHighlight2 || (exports2.DocumentHighlight = DocumentHighlight2 = {}));
      var SymbolKind;
      (function(SymbolKind2) {
        SymbolKind2.File = 1;
        SymbolKind2.Module = 2;
        SymbolKind2.Namespace = 3;
        SymbolKind2.Package = 4;
        SymbolKind2.Class = 5;
        SymbolKind2.Method = 6;
        SymbolKind2.Property = 7;
        SymbolKind2.Field = 8;
        SymbolKind2.Constructor = 9;
        SymbolKind2.Enum = 10;
        SymbolKind2.Interface = 11;
        SymbolKind2.Function = 12;
        SymbolKind2.Variable = 13;
        SymbolKind2.Constant = 14;
        SymbolKind2.String = 15;
        SymbolKind2.Number = 16;
        SymbolKind2.Boolean = 17;
        SymbolKind2.Array = 18;
        SymbolKind2.Object = 19;
        SymbolKind2.Key = 20;
        SymbolKind2.Null = 21;
        SymbolKind2.EnumMember = 22;
        SymbolKind2.Struct = 23;
        SymbolKind2.Event = 24;
        SymbolKind2.Operator = 25;
        SymbolKind2.TypeParameter = 26;
      })(SymbolKind || (exports2.SymbolKind = SymbolKind = {}));
      var SymbolTag;
      (function(SymbolTag2) {
        SymbolTag2.Deprecated = 1;
      })(SymbolTag || (exports2.SymbolTag = SymbolTag = {}));
      var SymbolInformation2;
      (function(SymbolInformation3) {
        function create(name, kind, range, uri, containerName) {
          var result = {
            name,
            kind,
            location: { uri, range }
          };
          if (containerName) {
            result.containerName = containerName;
          }
          return result;
        }
        SymbolInformation3.create = create;
      })(SymbolInformation2 || (exports2.SymbolInformation = SymbolInformation2 = {}));
      var WorkspaceSymbol;
      (function(WorkspaceSymbol2) {
        function create(name, kind, uri, range) {
          return range !== void 0 ? { name, kind, location: { uri, range } } : { name, kind, location: { uri } };
        }
        WorkspaceSymbol2.create = create;
      })(WorkspaceSymbol || (exports2.WorkspaceSymbol = WorkspaceSymbol = {}));
      var DocumentSymbol2;
      (function(DocumentSymbol3) {
        function create(name, detail, kind, range, selectionRange, children) {
          var result = {
            name,
            detail,
            kind,
            range,
            selectionRange
          };
          if (children !== void 0) {
            result.children = children;
          }
          return result;
        }
        DocumentSymbol3.create = create;
        function is(value) {
          var candidate = value;
          return candidate && Is.string(candidate.name) && Is.number(candidate.kind) && Range2.is(candidate.range) && Range2.is(candidate.selectionRange) && (candidate.detail === void 0 || Is.string(candidate.detail)) && (candidate.deprecated === void 0 || Is.boolean(candidate.deprecated)) && (candidate.children === void 0 || Array.isArray(candidate.children)) && (candidate.tags === void 0 || Array.isArray(candidate.tags));
        }
        DocumentSymbol3.is = is;
      })(DocumentSymbol2 || (exports2.DocumentSymbol = DocumentSymbol2 = {}));
      var CodeActionKind2;
      (function(CodeActionKind3) {
        CodeActionKind3.Empty = "";
        CodeActionKind3.QuickFix = "quickfix";
        CodeActionKind3.Refactor = "refactor";
        CodeActionKind3.RefactorExtract = "refactor.extract";
        CodeActionKind3.RefactorInline = "refactor.inline";
        CodeActionKind3.RefactorRewrite = "refactor.rewrite";
        CodeActionKind3.Source = "source";
        CodeActionKind3.SourceOrganizeImports = "source.organizeImports";
        CodeActionKind3.SourceFixAll = "source.fixAll";
      })(CodeActionKind2 || (exports2.CodeActionKind = CodeActionKind2 = {}));
      var CodeActionTriggerKind;
      (function(CodeActionTriggerKind2) {
        CodeActionTriggerKind2.Invoked = 1;
        CodeActionTriggerKind2.Automatic = 2;
      })(CodeActionTriggerKind || (exports2.CodeActionTriggerKind = CodeActionTriggerKind = {}));
      var CodeActionContext;
      (function(CodeActionContext2) {
        function create(diagnostics, only, triggerKind) {
          var result = { diagnostics };
          if (only !== void 0 && only !== null) {
            result.only = only;
          }
          if (triggerKind !== void 0 && triggerKind !== null) {
            result.triggerKind = triggerKind;
          }
          return result;
        }
        CodeActionContext2.create = create;
        function is(value) {
          var candidate = value;
          return Is.defined(candidate) && Is.typedArray(candidate.diagnostics, Diagnostic.is) && (candidate.only === void 0 || Is.typedArray(candidate.only, Is.string)) && (candidate.triggerKind === void 0 || candidate.triggerKind === CodeActionTriggerKind.Invoked || candidate.triggerKind === CodeActionTriggerKind.Automatic);
        }
        CodeActionContext2.is = is;
      })(CodeActionContext || (exports2.CodeActionContext = CodeActionContext = {}));
      var CodeAction2;
      (function(CodeAction3) {
        function create(title, kindOrCommandOrEdit, kind) {
          var result = { title };
          var checkKind = true;
          if (typeof kindOrCommandOrEdit === "string") {
            checkKind = false;
            result.kind = kindOrCommandOrEdit;
          } else if (Command.is(kindOrCommandOrEdit)) {
            result.command = kindOrCommandOrEdit;
          } else {
            result.edit = kindOrCommandOrEdit;
          }
          if (checkKind && kind !== void 0) {
            result.kind = kind;
          }
          return result;
        }
        CodeAction3.create = create;
        function is(value) {
          var candidate = value;
          return candidate && Is.string(candidate.title) && (candidate.diagnostics === void 0 || Is.typedArray(candidate.diagnostics, Diagnostic.is)) && (candidate.kind === void 0 || Is.string(candidate.kind)) && (candidate.edit !== void 0 || candidate.command !== void 0) && (candidate.command === void 0 || Command.is(candidate.command)) && (candidate.isPreferred === void 0 || Is.boolean(candidate.isPreferred)) && (candidate.edit === void 0 || WorkspaceEdit2.is(candidate.edit));
        }
        CodeAction3.is = is;
      })(CodeAction2 || (exports2.CodeAction = CodeAction2 = {}));
      var CodeLens;
      (function(CodeLens2) {
        function create(range, data) {
          var result = { range };
          if (Is.defined(data)) {
            result.data = data;
          }
          return result;
        }
        CodeLens2.create = create;
        function is(value) {
          var candidate = value;
          return Is.defined(candidate) && Range2.is(candidate.range) && (Is.undefined(candidate.command) || Command.is(candidate.command));
        }
        CodeLens2.is = is;
      })(CodeLens || (exports2.CodeLens = CodeLens = {}));
      var FormattingOptions;
      (function(FormattingOptions2) {
        function create(tabSize, insertSpaces) {
          return { tabSize, insertSpaces };
        }
        FormattingOptions2.create = create;
        function is(value) {
          var candidate = value;
          return Is.defined(candidate) && Is.uinteger(candidate.tabSize) && Is.boolean(candidate.insertSpaces);
        }
        FormattingOptions2.is = is;
      })(FormattingOptions || (exports2.FormattingOptions = FormattingOptions = {}));
      var DocumentLink;
      (function(DocumentLink2) {
        function create(range, target, data) {
          return { range, target, data };
        }
        DocumentLink2.create = create;
        function is(value) {
          var candidate = value;
          return Is.defined(candidate) && Range2.is(candidate.range) && (Is.undefined(candidate.target) || Is.string(candidate.target));
        }
        DocumentLink2.is = is;
      })(DocumentLink || (exports2.DocumentLink = DocumentLink = {}));
      var SelectionRange;
      (function(SelectionRange2) {
        function create(range, parent) {
          return { range, parent };
        }
        SelectionRange2.create = create;
        function is(value) {
          var candidate = value;
          return Is.objectLiteral(candidate) && Range2.is(candidate.range) && (candidate.parent === void 0 || SelectionRange2.is(candidate.parent));
        }
        SelectionRange2.is = is;
      })(SelectionRange || (exports2.SelectionRange = SelectionRange = {}));
      var SemanticTokenTypes;
      (function(SemanticTokenTypes2) {
        SemanticTokenTypes2["namespace"] = "namespace";
        SemanticTokenTypes2["type"] = "type";
        SemanticTokenTypes2["class"] = "class";
        SemanticTokenTypes2["enum"] = "enum";
        SemanticTokenTypes2["interface"] = "interface";
        SemanticTokenTypes2["struct"] = "struct";
        SemanticTokenTypes2["typeParameter"] = "typeParameter";
        SemanticTokenTypes2["parameter"] = "parameter";
        SemanticTokenTypes2["variable"] = "variable";
        SemanticTokenTypes2["property"] = "property";
        SemanticTokenTypes2["enumMember"] = "enumMember";
        SemanticTokenTypes2["event"] = "event";
        SemanticTokenTypes2["function"] = "function";
        SemanticTokenTypes2["method"] = "method";
        SemanticTokenTypes2["macro"] = "macro";
        SemanticTokenTypes2["keyword"] = "keyword";
        SemanticTokenTypes2["modifier"] = "modifier";
        SemanticTokenTypes2["comment"] = "comment";
        SemanticTokenTypes2["string"] = "string";
        SemanticTokenTypes2["number"] = "number";
        SemanticTokenTypes2["regexp"] = "regexp";
        SemanticTokenTypes2["operator"] = "operator";
        SemanticTokenTypes2["decorator"] = "decorator";
      })(SemanticTokenTypes || (exports2.SemanticTokenTypes = SemanticTokenTypes = {}));
      var SemanticTokenModifiers;
      (function(SemanticTokenModifiers2) {
        SemanticTokenModifiers2["declaration"] = "declaration";
        SemanticTokenModifiers2["definition"] = "definition";
        SemanticTokenModifiers2["readonly"] = "readonly";
        SemanticTokenModifiers2["static"] = "static";
        SemanticTokenModifiers2["deprecated"] = "deprecated";
        SemanticTokenModifiers2["abstract"] = "abstract";
        SemanticTokenModifiers2["async"] = "async";
        SemanticTokenModifiers2["modification"] = "modification";
        SemanticTokenModifiers2["documentation"] = "documentation";
        SemanticTokenModifiers2["defaultLibrary"] = "defaultLibrary";
      })(SemanticTokenModifiers || (exports2.SemanticTokenModifiers = SemanticTokenModifiers = {}));
      var SemanticTokens;
      (function(SemanticTokens2) {
        function is(value) {
          var candidate = value;
          return Is.objectLiteral(candidate) && (candidate.resultId === void 0 || typeof candidate.resultId === "string") && Array.isArray(candidate.data) && (candidate.data.length === 0 || typeof candidate.data[0] === "number");
        }
        SemanticTokens2.is = is;
      })(SemanticTokens || (exports2.SemanticTokens = SemanticTokens = {}));
      var InlineValueText;
      (function(InlineValueText2) {
        function create(range, text) {
          return { range, text };
        }
        InlineValueText2.create = create;
        function is(value) {
          var candidate = value;
          return candidate !== void 0 && candidate !== null && Range2.is(candidate.range) && Is.string(candidate.text);
        }
        InlineValueText2.is = is;
      })(InlineValueText || (exports2.InlineValueText = InlineValueText = {}));
      var InlineValueVariableLookup;
      (function(InlineValueVariableLookup2) {
        function create(range, variableName, caseSensitiveLookup) {
          return { range, variableName, caseSensitiveLookup };
        }
        InlineValueVariableLookup2.create = create;
        function is(value) {
          var candidate = value;
          return candidate !== void 0 && candidate !== null && Range2.is(candidate.range) && Is.boolean(candidate.caseSensitiveLookup) && (Is.string(candidate.variableName) || candidate.variableName === void 0);
        }
        InlineValueVariableLookup2.is = is;
      })(InlineValueVariableLookup || (exports2.InlineValueVariableLookup = InlineValueVariableLookup = {}));
      var InlineValueEvaluatableExpression;
      (function(InlineValueEvaluatableExpression2) {
        function create(range, expression) {
          return { range, expression };
        }
        InlineValueEvaluatableExpression2.create = create;
        function is(value) {
          var candidate = value;
          return candidate !== void 0 && candidate !== null && Range2.is(candidate.range) && (Is.string(candidate.expression) || candidate.expression === void 0);
        }
        InlineValueEvaluatableExpression2.is = is;
      })(InlineValueEvaluatableExpression || (exports2.InlineValueEvaluatableExpression = InlineValueEvaluatableExpression = {}));
      var InlineValueContext;
      (function(InlineValueContext2) {
        function create(frameId, stoppedLocation) {
          return { frameId, stoppedLocation };
        }
        InlineValueContext2.create = create;
        function is(value) {
          var candidate = value;
          return Is.defined(candidate) && Range2.is(value.stoppedLocation);
        }
        InlineValueContext2.is = is;
      })(InlineValueContext || (exports2.InlineValueContext = InlineValueContext = {}));
      var InlayHintKind;
      (function(InlayHintKind2) {
        InlayHintKind2.Type = 1;
        InlayHintKind2.Parameter = 2;
        function is(value) {
          return value === 1 || value === 2;
        }
        InlayHintKind2.is = is;
      })(InlayHintKind || (exports2.InlayHintKind = InlayHintKind = {}));
      var InlayHintLabelPart;
      (function(InlayHintLabelPart2) {
        function create(value) {
          return { value };
        }
        InlayHintLabelPart2.create = create;
        function is(value) {
          var candidate = value;
          return Is.objectLiteral(candidate) && (candidate.tooltip === void 0 || Is.string(candidate.tooltip) || MarkupContent.is(candidate.tooltip)) && (candidate.location === void 0 || Location2.is(candidate.location)) && (candidate.command === void 0 || Command.is(candidate.command));
        }
        InlayHintLabelPart2.is = is;
      })(InlayHintLabelPart || (exports2.InlayHintLabelPart = InlayHintLabelPart = {}));
      var InlayHint;
      (function(InlayHint2) {
        function create(position, label, kind) {
          var result = { position, label };
          if (kind !== void 0) {
            result.kind = kind;
          }
          return result;
        }
        InlayHint2.create = create;
        function is(value) {
          var candidate = value;
          return Is.objectLiteral(candidate) && Position.is(candidate.position) && (Is.string(candidate.label) || Is.typedArray(candidate.label, InlayHintLabelPart.is)) && (candidate.kind === void 0 || InlayHintKind.is(candidate.kind)) && candidate.textEdits === void 0 || Is.typedArray(candidate.textEdits, TextEdit2.is) && (candidate.tooltip === void 0 || Is.string(candidate.tooltip) || MarkupContent.is(candidate.tooltip)) && (candidate.paddingLeft === void 0 || Is.boolean(candidate.paddingLeft)) && (candidate.paddingRight === void 0 || Is.boolean(candidate.paddingRight));
        }
        InlayHint2.is = is;
      })(InlayHint || (exports2.InlayHint = InlayHint = {}));
      var StringValue;
      (function(StringValue2) {
        function createSnippet(value) {
          return { kind: "snippet", value };
        }
        StringValue2.createSnippet = createSnippet;
      })(StringValue || (exports2.StringValue = StringValue = {}));
      var InlineCompletionItem;
      (function(InlineCompletionItem2) {
        function create(insertText, filterText, range, command) {
          return { insertText, filterText, range, command };
        }
        InlineCompletionItem2.create = create;
      })(InlineCompletionItem || (exports2.InlineCompletionItem = InlineCompletionItem = {}));
      var InlineCompletionList;
      (function(InlineCompletionList2) {
        function create(items) {
          return { items };
        }
        InlineCompletionList2.create = create;
      })(InlineCompletionList || (exports2.InlineCompletionList = InlineCompletionList = {}));
      var InlineCompletionTriggerKind;
      (function(InlineCompletionTriggerKind2) {
        InlineCompletionTriggerKind2.Invoked = 0;
        InlineCompletionTriggerKind2.Automatic = 1;
      })(InlineCompletionTriggerKind || (exports2.InlineCompletionTriggerKind = InlineCompletionTriggerKind = {}));
      var SelectedCompletionInfo;
      (function(SelectedCompletionInfo2) {
        function create(range, text) {
          return { range, text };
        }
        SelectedCompletionInfo2.create = create;
      })(SelectedCompletionInfo || (exports2.SelectedCompletionInfo = SelectedCompletionInfo = {}));
      var InlineCompletionContext;
      (function(InlineCompletionContext2) {
        function create(triggerKind, selectedCompletionInfo) {
          return { triggerKind, selectedCompletionInfo };
        }
        InlineCompletionContext2.create = create;
      })(InlineCompletionContext || (exports2.InlineCompletionContext = InlineCompletionContext = {}));
      var WorkspaceFolder;
      (function(WorkspaceFolder2) {
        function is(value) {
          var candidate = value;
          return Is.objectLiteral(candidate) && URI2.is(candidate.uri) && Is.string(candidate.name);
        }
        WorkspaceFolder2.is = is;
      })(WorkspaceFolder || (exports2.WorkspaceFolder = WorkspaceFolder = {}));
      exports2.EOL = ["\n", "\r\n", "\r"];
      var TextDocument2;
      (function(TextDocument3) {
        function create(uri, languageId, version, content) {
          return new FullTextDocument2(uri, languageId, version, content);
        }
        TextDocument3.create = create;
        function is(value) {
          var candidate = value;
          return Is.defined(candidate) && Is.string(candidate.uri) && (Is.undefined(candidate.languageId) || Is.string(candidate.languageId)) && Is.uinteger(candidate.lineCount) && Is.func(candidate.getText) && Is.func(candidate.positionAt) && Is.func(candidate.offsetAt) ? true : false;
        }
        TextDocument3.is = is;
        function applyEdits(document, edits) {
          var text = document.getText();
          var sortedEdits = mergeSort2(edits, function(a, b) {
            var diff = a.range.start.line - b.range.start.line;
            if (diff === 0) {
              return a.range.start.character - b.range.start.character;
            }
            return diff;
          });
          var lastModifiedOffset = text.length;
          for (var i = sortedEdits.length - 1; i >= 0; i--) {
            var e = sortedEdits[i];
            var startOffset = document.offsetAt(e.range.start);
            var endOffset = document.offsetAt(e.range.end);
            if (endOffset <= lastModifiedOffset) {
              text = text.substring(0, startOffset) + e.newText + text.substring(endOffset, text.length);
            } else {
              throw new Error("Overlapping edit");
            }
            lastModifiedOffset = startOffset;
          }
          return text;
        }
        TextDocument3.applyEdits = applyEdits;
        function mergeSort2(data, compare) {
          if (data.length <= 1) {
            return data;
          }
          var p = data.length / 2 | 0;
          var left = data.slice(0, p);
          var right = data.slice(p);
          mergeSort2(left, compare);
          mergeSort2(right, compare);
          var leftIdx = 0;
          var rightIdx = 0;
          var i = 0;
          while (leftIdx < left.length && rightIdx < right.length) {
            var ret = compare(left[leftIdx], right[rightIdx]);
            if (ret <= 0) {
              data[i++] = left[leftIdx++];
            } else {
              data[i++] = right[rightIdx++];
            }
          }
          while (leftIdx < left.length) {
            data[i++] = left[leftIdx++];
          }
          while (rightIdx < right.length) {
            data[i++] = right[rightIdx++];
          }
          return data;
        }
      })(TextDocument2 || (exports2.TextDocument = TextDocument2 = {}));
      var FullTextDocument2 = (
        /** @class */
        (function() {
          function FullTextDocument3(uri, languageId, version, content) {
            this._uri = uri;
            this._languageId = languageId;
            this._version = version;
            this._content = content;
            this._lineOffsets = void 0;
          }
          Object.defineProperty(FullTextDocument3.prototype, "uri", {
            get: function() {
              return this._uri;
            },
            enumerable: false,
            configurable: true
          });
          Object.defineProperty(FullTextDocument3.prototype, "languageId", {
            get: function() {
              return this._languageId;
            },
            enumerable: false,
            configurable: true
          });
          Object.defineProperty(FullTextDocument3.prototype, "version", {
            get: function() {
              return this._version;
            },
            enumerable: false,
            configurable: true
          });
          FullTextDocument3.prototype.getText = function(range) {
            if (range) {
              var start = this.offsetAt(range.start);
              var end = this.offsetAt(range.end);
              return this._content.substring(start, end);
            }
            return this._content;
          };
          FullTextDocument3.prototype.update = function(event, version) {
            this._content = event.text;
            this._version = version;
            this._lineOffsets = void 0;
          };
          FullTextDocument3.prototype.getLineOffsets = function() {
            if (this._lineOffsets === void 0) {
              var lineOffsets = [];
              var text = this._content;
              var isLineStart = true;
              for (var i = 0; i < text.length; i++) {
                if (isLineStart) {
                  lineOffsets.push(i);
                  isLineStart = false;
                }
                var ch = text.charAt(i);
                isLineStart = ch === "\r" || ch === "\n";
                if (ch === "\r" && i + 1 < text.length && text.charAt(i + 1) === "\n") {
                  i++;
                }
              }
              if (isLineStart && text.length > 0) {
                lineOffsets.push(text.length);
              }
              this._lineOffsets = lineOffsets;
            }
            return this._lineOffsets;
          };
          FullTextDocument3.prototype.positionAt = function(offset) {
            offset = Math.max(Math.min(offset, this._content.length), 0);
            var lineOffsets = this.getLineOffsets();
            var low = 0, high = lineOffsets.length;
            if (high === 0) {
              return Position.create(0, offset);
            }
            while (low < high) {
              var mid = Math.floor((low + high) / 2);
              if (lineOffsets[mid] > offset) {
                high = mid;
              } else {
                low = mid + 1;
              }
            }
            var line = low - 1;
            return Position.create(line, offset - lineOffsets[line]);
          };
          FullTextDocument3.prototype.offsetAt = function(position) {
            var lineOffsets = this.getLineOffsets();
            if (position.line >= lineOffsets.length) {
              return this._content.length;
            } else if (position.line < 0) {
              return 0;
            }
            var lineOffset = lineOffsets[position.line];
            var nextLineOffset = position.line + 1 < lineOffsets.length ? lineOffsets[position.line + 1] : this._content.length;
            return Math.max(Math.min(lineOffset + position.character, nextLineOffset), lineOffset);
          };
          Object.defineProperty(FullTextDocument3.prototype, "lineCount", {
            get: function() {
              return this.getLineOffsets().length;
            },
            enumerable: false,
            configurable: true
          });
          return FullTextDocument3;
        })()
      );
      var Is;
      (function(Is2) {
        var toString = Object.prototype.toString;
        function defined(value) {
          return typeof value !== "undefined";
        }
        Is2.defined = defined;
        function undefined2(value) {
          return typeof value === "undefined";
        }
        Is2.undefined = undefined2;
        function boolean(value) {
          return value === true || value === false;
        }
        Is2.boolean = boolean;
        function string(value) {
          return toString.call(value) === "[object String]";
        }
        Is2.string = string;
        function number(value) {
          return toString.call(value) === "[object Number]";
        }
        Is2.number = number;
        function numberRange(value, min, max) {
          return toString.call(value) === "[object Number]" && min <= value && value <= max;
        }
        Is2.numberRange = numberRange;
        function integer2(value) {
          return toString.call(value) === "[object Number]" && -2147483648 <= value && value <= 2147483647;
        }
        Is2.integer = integer2;
        function uinteger2(value) {
          return toString.call(value) === "[object Number]" && 0 <= value && value <= 2147483647;
        }
        Is2.uinteger = uinteger2;
        function func(value) {
          return toString.call(value) === "[object Function]";
        }
        Is2.func = func;
        function objectLiteral(value) {
          return value !== null && typeof value === "object";
        }
        Is2.objectLiteral = objectLiteral;
        function typedArray(value, check) {
          return Array.isArray(value) && value.every(check);
        }
        Is2.typedArray = typedArray;
      })(Is || (Is = {}));
    });
  }
});

// node_modules/vscode-languageserver-protocol/lib/common/messages.js
var require_messages2 = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/common/messages.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ProtocolNotificationType = exports.ProtocolNotificationType0 = exports.ProtocolRequestType = exports.ProtocolRequestType0 = exports.RegistrationType = exports.MessageDirection = void 0;
    var vscode_jsonrpc_1 = require_main();
    var MessageDirection;
    (function(MessageDirection2) {
      MessageDirection2["clientToServer"] = "clientToServer";
      MessageDirection2["serverToClient"] = "serverToClient";
      MessageDirection2["both"] = "both";
    })(MessageDirection || (exports.MessageDirection = MessageDirection = {}));
    var RegistrationType = class {
      constructor(method) {
        this.method = method;
      }
    };
    exports.RegistrationType = RegistrationType;
    var ProtocolRequestType0 = class extends vscode_jsonrpc_1.RequestType0 {
      constructor(method) {
        super(method);
      }
    };
    exports.ProtocolRequestType0 = ProtocolRequestType0;
    var ProtocolRequestType = class extends vscode_jsonrpc_1.RequestType {
      constructor(method) {
        super(method, vscode_jsonrpc_1.ParameterStructures.byName);
      }
    };
    exports.ProtocolRequestType = ProtocolRequestType;
    var ProtocolNotificationType0 = class extends vscode_jsonrpc_1.NotificationType0 {
      constructor(method) {
        super(method);
      }
    };
    exports.ProtocolNotificationType0 = ProtocolNotificationType0;
    var ProtocolNotificationType = class extends vscode_jsonrpc_1.NotificationType {
      constructor(method) {
        super(method, vscode_jsonrpc_1.ParameterStructures.byName);
      }
    };
    exports.ProtocolNotificationType = ProtocolNotificationType;
  }
});

// node_modules/vscode-languageserver-protocol/lib/common/utils/is.js
var require_is3 = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/common/utils/is.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.objectLiteral = exports.typedArray = exports.stringArray = exports.array = exports.func = exports.error = exports.number = exports.string = exports.boolean = void 0;
    function boolean(value) {
      return value === true || value === false;
    }
    exports.boolean = boolean;
    function string(value) {
      return typeof value === "string" || value instanceof String;
    }
    exports.string = string;
    function number(value) {
      return typeof value === "number" || value instanceof Number;
    }
    exports.number = number;
    function error(value) {
      return value instanceof Error;
    }
    exports.error = error;
    function func(value) {
      return typeof value === "function";
    }
    exports.func = func;
    function array(value) {
      return Array.isArray(value);
    }
    exports.array = array;
    function stringArray(value) {
      return array(value) && value.every((elem) => string(elem));
    }
    exports.stringArray = stringArray;
    function typedArray(value, check) {
      return Array.isArray(value) && value.every(check);
    }
    exports.typedArray = typedArray;
    function objectLiteral(value) {
      return value !== null && typeof value === "object";
    }
    exports.objectLiteral = objectLiteral;
  }
});

// node_modules/vscode-languageserver-protocol/lib/common/protocol.implementation.js
var require_protocol_implementation = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/common/protocol.implementation.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ImplementationRequest = void 0;
    var messages_1 = require_messages2();
    var ImplementationRequest;
    (function(ImplementationRequest2) {
      ImplementationRequest2.method = "textDocument/implementation";
      ImplementationRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      ImplementationRequest2.type = new messages_1.ProtocolRequestType(ImplementationRequest2.method);
    })(ImplementationRequest || (exports.ImplementationRequest = ImplementationRequest = {}));
  }
});

// node_modules/vscode-languageserver-protocol/lib/common/protocol.typeDefinition.js
var require_protocol_typeDefinition = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/common/protocol.typeDefinition.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.TypeDefinitionRequest = void 0;
    var messages_1 = require_messages2();
    var TypeDefinitionRequest;
    (function(TypeDefinitionRequest2) {
      TypeDefinitionRequest2.method = "textDocument/typeDefinition";
      TypeDefinitionRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      TypeDefinitionRequest2.type = new messages_1.ProtocolRequestType(TypeDefinitionRequest2.method);
    })(TypeDefinitionRequest || (exports.TypeDefinitionRequest = TypeDefinitionRequest = {}));
  }
});

// node_modules/vscode-languageserver-protocol/lib/common/protocol.workspaceFolder.js
var require_protocol_workspaceFolder = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/common/protocol.workspaceFolder.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.DidChangeWorkspaceFoldersNotification = exports.WorkspaceFoldersRequest = void 0;
    var messages_1 = require_messages2();
    var WorkspaceFoldersRequest;
    (function(WorkspaceFoldersRequest2) {
      WorkspaceFoldersRequest2.method = "workspace/workspaceFolders";
      WorkspaceFoldersRequest2.messageDirection = messages_1.MessageDirection.serverToClient;
      WorkspaceFoldersRequest2.type = new messages_1.ProtocolRequestType0(WorkspaceFoldersRequest2.method);
    })(WorkspaceFoldersRequest || (exports.WorkspaceFoldersRequest = WorkspaceFoldersRequest = {}));
    var DidChangeWorkspaceFoldersNotification;
    (function(DidChangeWorkspaceFoldersNotification2) {
      DidChangeWorkspaceFoldersNotification2.method = "workspace/didChangeWorkspaceFolders";
      DidChangeWorkspaceFoldersNotification2.messageDirection = messages_1.MessageDirection.clientToServer;
      DidChangeWorkspaceFoldersNotification2.type = new messages_1.ProtocolNotificationType(DidChangeWorkspaceFoldersNotification2.method);
    })(DidChangeWorkspaceFoldersNotification || (exports.DidChangeWorkspaceFoldersNotification = DidChangeWorkspaceFoldersNotification = {}));
  }
});

// node_modules/vscode-languageserver-protocol/lib/common/protocol.configuration.js
var require_protocol_configuration = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/common/protocol.configuration.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ConfigurationRequest = void 0;
    var messages_1 = require_messages2();
    var ConfigurationRequest;
    (function(ConfigurationRequest2) {
      ConfigurationRequest2.method = "workspace/configuration";
      ConfigurationRequest2.messageDirection = messages_1.MessageDirection.serverToClient;
      ConfigurationRequest2.type = new messages_1.ProtocolRequestType(ConfigurationRequest2.method);
    })(ConfigurationRequest || (exports.ConfigurationRequest = ConfigurationRequest = {}));
  }
});

// node_modules/vscode-languageserver-protocol/lib/common/protocol.colorProvider.js
var require_protocol_colorProvider = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/common/protocol.colorProvider.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ColorPresentationRequest = exports.DocumentColorRequest = void 0;
    var messages_1 = require_messages2();
    var DocumentColorRequest;
    (function(DocumentColorRequest2) {
      DocumentColorRequest2.method = "textDocument/documentColor";
      DocumentColorRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      DocumentColorRequest2.type = new messages_1.ProtocolRequestType(DocumentColorRequest2.method);
    })(DocumentColorRequest || (exports.DocumentColorRequest = DocumentColorRequest = {}));
    var ColorPresentationRequest;
    (function(ColorPresentationRequest2) {
      ColorPresentationRequest2.method = "textDocument/colorPresentation";
      ColorPresentationRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      ColorPresentationRequest2.type = new messages_1.ProtocolRequestType(ColorPresentationRequest2.method);
    })(ColorPresentationRequest || (exports.ColorPresentationRequest = ColorPresentationRequest = {}));
  }
});

// node_modules/vscode-languageserver-protocol/lib/common/protocol.foldingRange.js
var require_protocol_foldingRange = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/common/protocol.foldingRange.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.FoldingRangeRefreshRequest = exports.FoldingRangeRequest = void 0;
    var messages_1 = require_messages2();
    var FoldingRangeRequest;
    (function(FoldingRangeRequest2) {
      FoldingRangeRequest2.method = "textDocument/foldingRange";
      FoldingRangeRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      FoldingRangeRequest2.type = new messages_1.ProtocolRequestType(FoldingRangeRequest2.method);
    })(FoldingRangeRequest || (exports.FoldingRangeRequest = FoldingRangeRequest = {}));
    var FoldingRangeRefreshRequest;
    (function(FoldingRangeRefreshRequest2) {
      FoldingRangeRefreshRequest2.method = `workspace/foldingRange/refresh`;
      FoldingRangeRefreshRequest2.messageDirection = messages_1.MessageDirection.serverToClient;
      FoldingRangeRefreshRequest2.type = new messages_1.ProtocolRequestType0(FoldingRangeRefreshRequest2.method);
    })(FoldingRangeRefreshRequest || (exports.FoldingRangeRefreshRequest = FoldingRangeRefreshRequest = {}));
  }
});

// node_modules/vscode-languageserver-protocol/lib/common/protocol.declaration.js
var require_protocol_declaration = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/common/protocol.declaration.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.DeclarationRequest = void 0;
    var messages_1 = require_messages2();
    var DeclarationRequest;
    (function(DeclarationRequest2) {
      DeclarationRequest2.method = "textDocument/declaration";
      DeclarationRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      DeclarationRequest2.type = new messages_1.ProtocolRequestType(DeclarationRequest2.method);
    })(DeclarationRequest || (exports.DeclarationRequest = DeclarationRequest = {}));
  }
});

// node_modules/vscode-languageserver-protocol/lib/common/protocol.selectionRange.js
var require_protocol_selectionRange = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/common/protocol.selectionRange.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.SelectionRangeRequest = void 0;
    var messages_1 = require_messages2();
    var SelectionRangeRequest;
    (function(SelectionRangeRequest2) {
      SelectionRangeRequest2.method = "textDocument/selectionRange";
      SelectionRangeRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      SelectionRangeRequest2.type = new messages_1.ProtocolRequestType(SelectionRangeRequest2.method);
    })(SelectionRangeRequest || (exports.SelectionRangeRequest = SelectionRangeRequest = {}));
  }
});

// node_modules/vscode-languageserver-protocol/lib/common/protocol.progress.js
var require_protocol_progress = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/common/protocol.progress.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.WorkDoneProgressCancelNotification = exports.WorkDoneProgressCreateRequest = exports.WorkDoneProgress = void 0;
    var vscode_jsonrpc_1 = require_main();
    var messages_1 = require_messages2();
    var WorkDoneProgress;
    (function(WorkDoneProgress2) {
      WorkDoneProgress2.type = new vscode_jsonrpc_1.ProgressType();
      function is(value) {
        return value === WorkDoneProgress2.type;
      }
      WorkDoneProgress2.is = is;
    })(WorkDoneProgress || (exports.WorkDoneProgress = WorkDoneProgress = {}));
    var WorkDoneProgressCreateRequest;
    (function(WorkDoneProgressCreateRequest2) {
      WorkDoneProgressCreateRequest2.method = "window/workDoneProgress/create";
      WorkDoneProgressCreateRequest2.messageDirection = messages_1.MessageDirection.serverToClient;
      WorkDoneProgressCreateRequest2.type = new messages_1.ProtocolRequestType(WorkDoneProgressCreateRequest2.method);
    })(WorkDoneProgressCreateRequest || (exports.WorkDoneProgressCreateRequest = WorkDoneProgressCreateRequest = {}));
    var WorkDoneProgressCancelNotification;
    (function(WorkDoneProgressCancelNotification2) {
      WorkDoneProgressCancelNotification2.method = "window/workDoneProgress/cancel";
      WorkDoneProgressCancelNotification2.messageDirection = messages_1.MessageDirection.clientToServer;
      WorkDoneProgressCancelNotification2.type = new messages_1.ProtocolNotificationType(WorkDoneProgressCancelNotification2.method);
    })(WorkDoneProgressCancelNotification || (exports.WorkDoneProgressCancelNotification = WorkDoneProgressCancelNotification = {}));
  }
});

// node_modules/vscode-languageserver-protocol/lib/common/protocol.callHierarchy.js
var require_protocol_callHierarchy = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/common/protocol.callHierarchy.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.CallHierarchyOutgoingCallsRequest = exports.CallHierarchyIncomingCallsRequest = exports.CallHierarchyPrepareRequest = void 0;
    var messages_1 = require_messages2();
    var CallHierarchyPrepareRequest;
    (function(CallHierarchyPrepareRequest2) {
      CallHierarchyPrepareRequest2.method = "textDocument/prepareCallHierarchy";
      CallHierarchyPrepareRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      CallHierarchyPrepareRequest2.type = new messages_1.ProtocolRequestType(CallHierarchyPrepareRequest2.method);
    })(CallHierarchyPrepareRequest || (exports.CallHierarchyPrepareRequest = CallHierarchyPrepareRequest = {}));
    var CallHierarchyIncomingCallsRequest;
    (function(CallHierarchyIncomingCallsRequest2) {
      CallHierarchyIncomingCallsRequest2.method = "callHierarchy/incomingCalls";
      CallHierarchyIncomingCallsRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      CallHierarchyIncomingCallsRequest2.type = new messages_1.ProtocolRequestType(CallHierarchyIncomingCallsRequest2.method);
    })(CallHierarchyIncomingCallsRequest || (exports.CallHierarchyIncomingCallsRequest = CallHierarchyIncomingCallsRequest = {}));
    var CallHierarchyOutgoingCallsRequest;
    (function(CallHierarchyOutgoingCallsRequest2) {
      CallHierarchyOutgoingCallsRequest2.method = "callHierarchy/outgoingCalls";
      CallHierarchyOutgoingCallsRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      CallHierarchyOutgoingCallsRequest2.type = new messages_1.ProtocolRequestType(CallHierarchyOutgoingCallsRequest2.method);
    })(CallHierarchyOutgoingCallsRequest || (exports.CallHierarchyOutgoingCallsRequest = CallHierarchyOutgoingCallsRequest = {}));
  }
});

// node_modules/vscode-languageserver-protocol/lib/common/protocol.semanticTokens.js
var require_protocol_semanticTokens = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/common/protocol.semanticTokens.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.SemanticTokensRefreshRequest = exports.SemanticTokensRangeRequest = exports.SemanticTokensDeltaRequest = exports.SemanticTokensRequest = exports.SemanticTokensRegistrationType = exports.TokenFormat = void 0;
    var messages_1 = require_messages2();
    var TokenFormat;
    (function(TokenFormat2) {
      TokenFormat2.Relative = "relative";
    })(TokenFormat || (exports.TokenFormat = TokenFormat = {}));
    var SemanticTokensRegistrationType;
    (function(SemanticTokensRegistrationType2) {
      SemanticTokensRegistrationType2.method = "textDocument/semanticTokens";
      SemanticTokensRegistrationType2.type = new messages_1.RegistrationType(SemanticTokensRegistrationType2.method);
    })(SemanticTokensRegistrationType || (exports.SemanticTokensRegistrationType = SemanticTokensRegistrationType = {}));
    var SemanticTokensRequest;
    (function(SemanticTokensRequest2) {
      SemanticTokensRequest2.method = "textDocument/semanticTokens/full";
      SemanticTokensRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      SemanticTokensRequest2.type = new messages_1.ProtocolRequestType(SemanticTokensRequest2.method);
      SemanticTokensRequest2.registrationMethod = SemanticTokensRegistrationType.method;
    })(SemanticTokensRequest || (exports.SemanticTokensRequest = SemanticTokensRequest = {}));
    var SemanticTokensDeltaRequest;
    (function(SemanticTokensDeltaRequest2) {
      SemanticTokensDeltaRequest2.method = "textDocument/semanticTokens/full/delta";
      SemanticTokensDeltaRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      SemanticTokensDeltaRequest2.type = new messages_1.ProtocolRequestType(SemanticTokensDeltaRequest2.method);
      SemanticTokensDeltaRequest2.registrationMethod = SemanticTokensRegistrationType.method;
    })(SemanticTokensDeltaRequest || (exports.SemanticTokensDeltaRequest = SemanticTokensDeltaRequest = {}));
    var SemanticTokensRangeRequest;
    (function(SemanticTokensRangeRequest2) {
      SemanticTokensRangeRequest2.method = "textDocument/semanticTokens/range";
      SemanticTokensRangeRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      SemanticTokensRangeRequest2.type = new messages_1.ProtocolRequestType(SemanticTokensRangeRequest2.method);
      SemanticTokensRangeRequest2.registrationMethod = SemanticTokensRegistrationType.method;
    })(SemanticTokensRangeRequest || (exports.SemanticTokensRangeRequest = SemanticTokensRangeRequest = {}));
    var SemanticTokensRefreshRequest;
    (function(SemanticTokensRefreshRequest2) {
      SemanticTokensRefreshRequest2.method = `workspace/semanticTokens/refresh`;
      SemanticTokensRefreshRequest2.messageDirection = messages_1.MessageDirection.serverToClient;
      SemanticTokensRefreshRequest2.type = new messages_1.ProtocolRequestType0(SemanticTokensRefreshRequest2.method);
    })(SemanticTokensRefreshRequest || (exports.SemanticTokensRefreshRequest = SemanticTokensRefreshRequest = {}));
  }
});

// node_modules/vscode-languageserver-protocol/lib/common/protocol.showDocument.js
var require_protocol_showDocument = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/common/protocol.showDocument.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ShowDocumentRequest = void 0;
    var messages_1 = require_messages2();
    var ShowDocumentRequest;
    (function(ShowDocumentRequest2) {
      ShowDocumentRequest2.method = "window/showDocument";
      ShowDocumentRequest2.messageDirection = messages_1.MessageDirection.serverToClient;
      ShowDocumentRequest2.type = new messages_1.ProtocolRequestType(ShowDocumentRequest2.method);
    })(ShowDocumentRequest || (exports.ShowDocumentRequest = ShowDocumentRequest = {}));
  }
});

// node_modules/vscode-languageserver-protocol/lib/common/protocol.linkedEditingRange.js
var require_protocol_linkedEditingRange = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/common/protocol.linkedEditingRange.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.LinkedEditingRangeRequest = void 0;
    var messages_1 = require_messages2();
    var LinkedEditingRangeRequest;
    (function(LinkedEditingRangeRequest2) {
      LinkedEditingRangeRequest2.method = "textDocument/linkedEditingRange";
      LinkedEditingRangeRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      LinkedEditingRangeRequest2.type = new messages_1.ProtocolRequestType(LinkedEditingRangeRequest2.method);
    })(LinkedEditingRangeRequest || (exports.LinkedEditingRangeRequest = LinkedEditingRangeRequest = {}));
  }
});

// node_modules/vscode-languageserver-protocol/lib/common/protocol.fileOperations.js
var require_protocol_fileOperations = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/common/protocol.fileOperations.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.WillDeleteFilesRequest = exports.DidDeleteFilesNotification = exports.DidRenameFilesNotification = exports.WillRenameFilesRequest = exports.DidCreateFilesNotification = exports.WillCreateFilesRequest = exports.FileOperationPatternKind = void 0;
    var messages_1 = require_messages2();
    var FileOperationPatternKind;
    (function(FileOperationPatternKind2) {
      FileOperationPatternKind2.file = "file";
      FileOperationPatternKind2.folder = "folder";
    })(FileOperationPatternKind || (exports.FileOperationPatternKind = FileOperationPatternKind = {}));
    var WillCreateFilesRequest;
    (function(WillCreateFilesRequest2) {
      WillCreateFilesRequest2.method = "workspace/willCreateFiles";
      WillCreateFilesRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      WillCreateFilesRequest2.type = new messages_1.ProtocolRequestType(WillCreateFilesRequest2.method);
    })(WillCreateFilesRequest || (exports.WillCreateFilesRequest = WillCreateFilesRequest = {}));
    var DidCreateFilesNotification;
    (function(DidCreateFilesNotification2) {
      DidCreateFilesNotification2.method = "workspace/didCreateFiles";
      DidCreateFilesNotification2.messageDirection = messages_1.MessageDirection.clientToServer;
      DidCreateFilesNotification2.type = new messages_1.ProtocolNotificationType(DidCreateFilesNotification2.method);
    })(DidCreateFilesNotification || (exports.DidCreateFilesNotification = DidCreateFilesNotification = {}));
    var WillRenameFilesRequest;
    (function(WillRenameFilesRequest2) {
      WillRenameFilesRequest2.method = "workspace/willRenameFiles";
      WillRenameFilesRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      WillRenameFilesRequest2.type = new messages_1.ProtocolRequestType(WillRenameFilesRequest2.method);
    })(WillRenameFilesRequest || (exports.WillRenameFilesRequest = WillRenameFilesRequest = {}));
    var DidRenameFilesNotification;
    (function(DidRenameFilesNotification2) {
      DidRenameFilesNotification2.method = "workspace/didRenameFiles";
      DidRenameFilesNotification2.messageDirection = messages_1.MessageDirection.clientToServer;
      DidRenameFilesNotification2.type = new messages_1.ProtocolNotificationType(DidRenameFilesNotification2.method);
    })(DidRenameFilesNotification || (exports.DidRenameFilesNotification = DidRenameFilesNotification = {}));
    var DidDeleteFilesNotification;
    (function(DidDeleteFilesNotification2) {
      DidDeleteFilesNotification2.method = "workspace/didDeleteFiles";
      DidDeleteFilesNotification2.messageDirection = messages_1.MessageDirection.clientToServer;
      DidDeleteFilesNotification2.type = new messages_1.ProtocolNotificationType(DidDeleteFilesNotification2.method);
    })(DidDeleteFilesNotification || (exports.DidDeleteFilesNotification = DidDeleteFilesNotification = {}));
    var WillDeleteFilesRequest;
    (function(WillDeleteFilesRequest2) {
      WillDeleteFilesRequest2.method = "workspace/willDeleteFiles";
      WillDeleteFilesRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      WillDeleteFilesRequest2.type = new messages_1.ProtocolRequestType(WillDeleteFilesRequest2.method);
    })(WillDeleteFilesRequest || (exports.WillDeleteFilesRequest = WillDeleteFilesRequest = {}));
  }
});

// node_modules/vscode-languageserver-protocol/lib/common/protocol.moniker.js
var require_protocol_moniker = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/common/protocol.moniker.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.MonikerRequest = exports.MonikerKind = exports.UniquenessLevel = void 0;
    var messages_1 = require_messages2();
    var UniquenessLevel;
    (function(UniquenessLevel2) {
      UniquenessLevel2.document = "document";
      UniquenessLevel2.project = "project";
      UniquenessLevel2.group = "group";
      UniquenessLevel2.scheme = "scheme";
      UniquenessLevel2.global = "global";
    })(UniquenessLevel || (exports.UniquenessLevel = UniquenessLevel = {}));
    var MonikerKind;
    (function(MonikerKind2) {
      MonikerKind2.$import = "import";
      MonikerKind2.$export = "export";
      MonikerKind2.local = "local";
    })(MonikerKind || (exports.MonikerKind = MonikerKind = {}));
    var MonikerRequest;
    (function(MonikerRequest2) {
      MonikerRequest2.method = "textDocument/moniker";
      MonikerRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      MonikerRequest2.type = new messages_1.ProtocolRequestType(MonikerRequest2.method);
    })(MonikerRequest || (exports.MonikerRequest = MonikerRequest = {}));
  }
});

// node_modules/vscode-languageserver-protocol/lib/common/protocol.typeHierarchy.js
var require_protocol_typeHierarchy = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/common/protocol.typeHierarchy.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.TypeHierarchySubtypesRequest = exports.TypeHierarchySupertypesRequest = exports.TypeHierarchyPrepareRequest = void 0;
    var messages_1 = require_messages2();
    var TypeHierarchyPrepareRequest;
    (function(TypeHierarchyPrepareRequest2) {
      TypeHierarchyPrepareRequest2.method = "textDocument/prepareTypeHierarchy";
      TypeHierarchyPrepareRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      TypeHierarchyPrepareRequest2.type = new messages_1.ProtocolRequestType(TypeHierarchyPrepareRequest2.method);
    })(TypeHierarchyPrepareRequest || (exports.TypeHierarchyPrepareRequest = TypeHierarchyPrepareRequest = {}));
    var TypeHierarchySupertypesRequest;
    (function(TypeHierarchySupertypesRequest2) {
      TypeHierarchySupertypesRequest2.method = "typeHierarchy/supertypes";
      TypeHierarchySupertypesRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      TypeHierarchySupertypesRequest2.type = new messages_1.ProtocolRequestType(TypeHierarchySupertypesRequest2.method);
    })(TypeHierarchySupertypesRequest || (exports.TypeHierarchySupertypesRequest = TypeHierarchySupertypesRequest = {}));
    var TypeHierarchySubtypesRequest;
    (function(TypeHierarchySubtypesRequest2) {
      TypeHierarchySubtypesRequest2.method = "typeHierarchy/subtypes";
      TypeHierarchySubtypesRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      TypeHierarchySubtypesRequest2.type = new messages_1.ProtocolRequestType(TypeHierarchySubtypesRequest2.method);
    })(TypeHierarchySubtypesRequest || (exports.TypeHierarchySubtypesRequest = TypeHierarchySubtypesRequest = {}));
  }
});

// node_modules/vscode-languageserver-protocol/lib/common/protocol.inlineValue.js
var require_protocol_inlineValue = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/common/protocol.inlineValue.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.InlineValueRefreshRequest = exports.InlineValueRequest = void 0;
    var messages_1 = require_messages2();
    var InlineValueRequest;
    (function(InlineValueRequest2) {
      InlineValueRequest2.method = "textDocument/inlineValue";
      InlineValueRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      InlineValueRequest2.type = new messages_1.ProtocolRequestType(InlineValueRequest2.method);
    })(InlineValueRequest || (exports.InlineValueRequest = InlineValueRequest = {}));
    var InlineValueRefreshRequest;
    (function(InlineValueRefreshRequest2) {
      InlineValueRefreshRequest2.method = `workspace/inlineValue/refresh`;
      InlineValueRefreshRequest2.messageDirection = messages_1.MessageDirection.serverToClient;
      InlineValueRefreshRequest2.type = new messages_1.ProtocolRequestType0(InlineValueRefreshRequest2.method);
    })(InlineValueRefreshRequest || (exports.InlineValueRefreshRequest = InlineValueRefreshRequest = {}));
  }
});

// node_modules/vscode-languageserver-protocol/lib/common/protocol.inlayHint.js
var require_protocol_inlayHint = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/common/protocol.inlayHint.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.InlayHintRefreshRequest = exports.InlayHintResolveRequest = exports.InlayHintRequest = void 0;
    var messages_1 = require_messages2();
    var InlayHintRequest;
    (function(InlayHintRequest2) {
      InlayHintRequest2.method = "textDocument/inlayHint";
      InlayHintRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      InlayHintRequest2.type = new messages_1.ProtocolRequestType(InlayHintRequest2.method);
    })(InlayHintRequest || (exports.InlayHintRequest = InlayHintRequest = {}));
    var InlayHintResolveRequest;
    (function(InlayHintResolveRequest2) {
      InlayHintResolveRequest2.method = "inlayHint/resolve";
      InlayHintResolveRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      InlayHintResolveRequest2.type = new messages_1.ProtocolRequestType(InlayHintResolveRequest2.method);
    })(InlayHintResolveRequest || (exports.InlayHintResolveRequest = InlayHintResolveRequest = {}));
    var InlayHintRefreshRequest;
    (function(InlayHintRefreshRequest2) {
      InlayHintRefreshRequest2.method = `workspace/inlayHint/refresh`;
      InlayHintRefreshRequest2.messageDirection = messages_1.MessageDirection.serverToClient;
      InlayHintRefreshRequest2.type = new messages_1.ProtocolRequestType0(InlayHintRefreshRequest2.method);
    })(InlayHintRefreshRequest || (exports.InlayHintRefreshRequest = InlayHintRefreshRequest = {}));
  }
});

// node_modules/vscode-languageserver-protocol/lib/common/protocol.diagnostic.js
var require_protocol_diagnostic = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/common/protocol.diagnostic.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.DiagnosticRefreshRequest = exports.WorkspaceDiagnosticRequest = exports.DocumentDiagnosticRequest = exports.DocumentDiagnosticReportKind = exports.DiagnosticServerCancellationData = void 0;
    var vscode_jsonrpc_1 = require_main();
    var Is = require_is3();
    var messages_1 = require_messages2();
    var DiagnosticServerCancellationData;
    (function(DiagnosticServerCancellationData2) {
      function is(value) {
        const candidate = value;
        return candidate && Is.boolean(candidate.retriggerRequest);
      }
      DiagnosticServerCancellationData2.is = is;
    })(DiagnosticServerCancellationData || (exports.DiagnosticServerCancellationData = DiagnosticServerCancellationData = {}));
    var DocumentDiagnosticReportKind;
    (function(DocumentDiagnosticReportKind2) {
      DocumentDiagnosticReportKind2.Full = "full";
      DocumentDiagnosticReportKind2.Unchanged = "unchanged";
    })(DocumentDiagnosticReportKind || (exports.DocumentDiagnosticReportKind = DocumentDiagnosticReportKind = {}));
    var DocumentDiagnosticRequest;
    (function(DocumentDiagnosticRequest2) {
      DocumentDiagnosticRequest2.method = "textDocument/diagnostic";
      DocumentDiagnosticRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      DocumentDiagnosticRequest2.type = new messages_1.ProtocolRequestType(DocumentDiagnosticRequest2.method);
      DocumentDiagnosticRequest2.partialResult = new vscode_jsonrpc_1.ProgressType();
    })(DocumentDiagnosticRequest || (exports.DocumentDiagnosticRequest = DocumentDiagnosticRequest = {}));
    var WorkspaceDiagnosticRequest;
    (function(WorkspaceDiagnosticRequest2) {
      WorkspaceDiagnosticRequest2.method = "workspace/diagnostic";
      WorkspaceDiagnosticRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      WorkspaceDiagnosticRequest2.type = new messages_1.ProtocolRequestType(WorkspaceDiagnosticRequest2.method);
      WorkspaceDiagnosticRequest2.partialResult = new vscode_jsonrpc_1.ProgressType();
    })(WorkspaceDiagnosticRequest || (exports.WorkspaceDiagnosticRequest = WorkspaceDiagnosticRequest = {}));
    var DiagnosticRefreshRequest;
    (function(DiagnosticRefreshRequest2) {
      DiagnosticRefreshRequest2.method = `workspace/diagnostic/refresh`;
      DiagnosticRefreshRequest2.messageDirection = messages_1.MessageDirection.serverToClient;
      DiagnosticRefreshRequest2.type = new messages_1.ProtocolRequestType0(DiagnosticRefreshRequest2.method);
    })(DiagnosticRefreshRequest || (exports.DiagnosticRefreshRequest = DiagnosticRefreshRequest = {}));
  }
});

// node_modules/vscode-languageserver-protocol/lib/common/protocol.notebook.js
var require_protocol_notebook = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/common/protocol.notebook.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.DidCloseNotebookDocumentNotification = exports.DidSaveNotebookDocumentNotification = exports.DidChangeNotebookDocumentNotification = exports.NotebookCellArrayChange = exports.DidOpenNotebookDocumentNotification = exports.NotebookDocumentSyncRegistrationType = exports.NotebookDocument = exports.NotebookCell = exports.ExecutionSummary = exports.NotebookCellKind = void 0;
    var vscode_languageserver_types_1 = require_main2();
    var Is = require_is3();
    var messages_1 = require_messages2();
    var NotebookCellKind;
    (function(NotebookCellKind2) {
      NotebookCellKind2.Markup = 1;
      NotebookCellKind2.Code = 2;
      function is(value) {
        return value === 1 || value === 2;
      }
      NotebookCellKind2.is = is;
    })(NotebookCellKind || (exports.NotebookCellKind = NotebookCellKind = {}));
    var ExecutionSummary;
    (function(ExecutionSummary2) {
      function create(executionOrder, success) {
        const result = { executionOrder };
        if (success === true || success === false) {
          result.success = success;
        }
        return result;
      }
      ExecutionSummary2.create = create;
      function is(value) {
        const candidate = value;
        return Is.objectLiteral(candidate) && vscode_languageserver_types_1.uinteger.is(candidate.executionOrder) && (candidate.success === void 0 || Is.boolean(candidate.success));
      }
      ExecutionSummary2.is = is;
      function equals(one, other) {
        if (one === other) {
          return true;
        }
        if (one === null || one === void 0 || other === null || other === void 0) {
          return false;
        }
        return one.executionOrder === other.executionOrder && one.success === other.success;
      }
      ExecutionSummary2.equals = equals;
    })(ExecutionSummary || (exports.ExecutionSummary = ExecutionSummary = {}));
    var NotebookCell;
    (function(NotebookCell2) {
      function create(kind, document) {
        return { kind, document };
      }
      NotebookCell2.create = create;
      function is(value) {
        const candidate = value;
        return Is.objectLiteral(candidate) && NotebookCellKind.is(candidate.kind) && vscode_languageserver_types_1.DocumentUri.is(candidate.document) && (candidate.metadata === void 0 || Is.objectLiteral(candidate.metadata));
      }
      NotebookCell2.is = is;
      function diff(one, two) {
        const result = /* @__PURE__ */ new Set();
        if (one.document !== two.document) {
          result.add("document");
        }
        if (one.kind !== two.kind) {
          result.add("kind");
        }
        if (one.executionSummary !== two.executionSummary) {
          result.add("executionSummary");
        }
        if ((one.metadata !== void 0 || two.metadata !== void 0) && !equalsMetadata(one.metadata, two.metadata)) {
          result.add("metadata");
        }
        if ((one.executionSummary !== void 0 || two.executionSummary !== void 0) && !ExecutionSummary.equals(one.executionSummary, two.executionSummary)) {
          result.add("executionSummary");
        }
        return result;
      }
      NotebookCell2.diff = diff;
      function equalsMetadata(one, other) {
        if (one === other) {
          return true;
        }
        if (one === null || one === void 0 || other === null || other === void 0) {
          return false;
        }
        if (typeof one !== typeof other) {
          return false;
        }
        if (typeof one !== "object") {
          return false;
        }
        const oneArray = Array.isArray(one);
        const otherArray = Array.isArray(other);
        if (oneArray !== otherArray) {
          return false;
        }
        if (oneArray && otherArray) {
          if (one.length !== other.length) {
            return false;
          }
          for (let i = 0; i < one.length; i++) {
            if (!equalsMetadata(one[i], other[i])) {
              return false;
            }
          }
        }
        if (Is.objectLiteral(one) && Is.objectLiteral(other)) {
          const oneKeys = Object.keys(one);
          const otherKeys = Object.keys(other);
          if (oneKeys.length !== otherKeys.length) {
            return false;
          }
          oneKeys.sort();
          otherKeys.sort();
          if (!equalsMetadata(oneKeys, otherKeys)) {
            return false;
          }
          for (let i = 0; i < oneKeys.length; i++) {
            const prop = oneKeys[i];
            if (!equalsMetadata(one[prop], other[prop])) {
              return false;
            }
          }
        }
        return true;
      }
    })(NotebookCell || (exports.NotebookCell = NotebookCell = {}));
    var NotebookDocument;
    (function(NotebookDocument2) {
      function create(uri, notebookType, version, cells) {
        return { uri, notebookType, version, cells };
      }
      NotebookDocument2.create = create;
      function is(value) {
        const candidate = value;
        return Is.objectLiteral(candidate) && Is.string(candidate.uri) && vscode_languageserver_types_1.integer.is(candidate.version) && Is.typedArray(candidate.cells, NotebookCell.is);
      }
      NotebookDocument2.is = is;
    })(NotebookDocument || (exports.NotebookDocument = NotebookDocument = {}));
    var NotebookDocumentSyncRegistrationType;
    (function(NotebookDocumentSyncRegistrationType2) {
      NotebookDocumentSyncRegistrationType2.method = "notebookDocument/sync";
      NotebookDocumentSyncRegistrationType2.messageDirection = messages_1.MessageDirection.clientToServer;
      NotebookDocumentSyncRegistrationType2.type = new messages_1.RegistrationType(NotebookDocumentSyncRegistrationType2.method);
    })(NotebookDocumentSyncRegistrationType || (exports.NotebookDocumentSyncRegistrationType = NotebookDocumentSyncRegistrationType = {}));
    var DidOpenNotebookDocumentNotification;
    (function(DidOpenNotebookDocumentNotification2) {
      DidOpenNotebookDocumentNotification2.method = "notebookDocument/didOpen";
      DidOpenNotebookDocumentNotification2.messageDirection = messages_1.MessageDirection.clientToServer;
      DidOpenNotebookDocumentNotification2.type = new messages_1.ProtocolNotificationType(DidOpenNotebookDocumentNotification2.method);
      DidOpenNotebookDocumentNotification2.registrationMethod = NotebookDocumentSyncRegistrationType.method;
    })(DidOpenNotebookDocumentNotification || (exports.DidOpenNotebookDocumentNotification = DidOpenNotebookDocumentNotification = {}));
    var NotebookCellArrayChange;
    (function(NotebookCellArrayChange2) {
      function is(value) {
        const candidate = value;
        return Is.objectLiteral(candidate) && vscode_languageserver_types_1.uinteger.is(candidate.start) && vscode_languageserver_types_1.uinteger.is(candidate.deleteCount) && (candidate.cells === void 0 || Is.typedArray(candidate.cells, NotebookCell.is));
      }
      NotebookCellArrayChange2.is = is;
      function create(start, deleteCount, cells) {
        const result = { start, deleteCount };
        if (cells !== void 0) {
          result.cells = cells;
        }
        return result;
      }
      NotebookCellArrayChange2.create = create;
    })(NotebookCellArrayChange || (exports.NotebookCellArrayChange = NotebookCellArrayChange = {}));
    var DidChangeNotebookDocumentNotification;
    (function(DidChangeNotebookDocumentNotification2) {
      DidChangeNotebookDocumentNotification2.method = "notebookDocument/didChange";
      DidChangeNotebookDocumentNotification2.messageDirection = messages_1.MessageDirection.clientToServer;
      DidChangeNotebookDocumentNotification2.type = new messages_1.ProtocolNotificationType(DidChangeNotebookDocumentNotification2.method);
      DidChangeNotebookDocumentNotification2.registrationMethod = NotebookDocumentSyncRegistrationType.method;
    })(DidChangeNotebookDocumentNotification || (exports.DidChangeNotebookDocumentNotification = DidChangeNotebookDocumentNotification = {}));
    var DidSaveNotebookDocumentNotification;
    (function(DidSaveNotebookDocumentNotification2) {
      DidSaveNotebookDocumentNotification2.method = "notebookDocument/didSave";
      DidSaveNotebookDocumentNotification2.messageDirection = messages_1.MessageDirection.clientToServer;
      DidSaveNotebookDocumentNotification2.type = new messages_1.ProtocolNotificationType(DidSaveNotebookDocumentNotification2.method);
      DidSaveNotebookDocumentNotification2.registrationMethod = NotebookDocumentSyncRegistrationType.method;
    })(DidSaveNotebookDocumentNotification || (exports.DidSaveNotebookDocumentNotification = DidSaveNotebookDocumentNotification = {}));
    var DidCloseNotebookDocumentNotification;
    (function(DidCloseNotebookDocumentNotification2) {
      DidCloseNotebookDocumentNotification2.method = "notebookDocument/didClose";
      DidCloseNotebookDocumentNotification2.messageDirection = messages_1.MessageDirection.clientToServer;
      DidCloseNotebookDocumentNotification2.type = new messages_1.ProtocolNotificationType(DidCloseNotebookDocumentNotification2.method);
      DidCloseNotebookDocumentNotification2.registrationMethod = NotebookDocumentSyncRegistrationType.method;
    })(DidCloseNotebookDocumentNotification || (exports.DidCloseNotebookDocumentNotification = DidCloseNotebookDocumentNotification = {}));
  }
});

// node_modules/vscode-languageserver-protocol/lib/common/protocol.inlineCompletion.js
var require_protocol_inlineCompletion = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/common/protocol.inlineCompletion.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.InlineCompletionRequest = void 0;
    var messages_1 = require_messages2();
    var InlineCompletionRequest;
    (function(InlineCompletionRequest2) {
      InlineCompletionRequest2.method = "textDocument/inlineCompletion";
      InlineCompletionRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      InlineCompletionRequest2.type = new messages_1.ProtocolRequestType(InlineCompletionRequest2.method);
    })(InlineCompletionRequest || (exports.InlineCompletionRequest = InlineCompletionRequest = {}));
  }
});

// node_modules/vscode-languageserver-protocol/lib/common/protocol.js
var require_protocol = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/common/protocol.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.WorkspaceSymbolRequest = exports.CodeActionResolveRequest = exports.CodeActionRequest = exports.DocumentSymbolRequest = exports.DocumentHighlightRequest = exports.ReferencesRequest = exports.DefinitionRequest = exports.SignatureHelpRequest = exports.SignatureHelpTriggerKind = exports.HoverRequest = exports.CompletionResolveRequest = exports.CompletionRequest = exports.CompletionTriggerKind = exports.PublishDiagnosticsNotification = exports.WatchKind = exports.RelativePattern = exports.FileChangeType = exports.DidChangeWatchedFilesNotification = exports.WillSaveTextDocumentWaitUntilRequest = exports.WillSaveTextDocumentNotification = exports.TextDocumentSaveReason = exports.DidSaveTextDocumentNotification = exports.DidCloseTextDocumentNotification = exports.DidChangeTextDocumentNotification = exports.TextDocumentContentChangeEvent = exports.DidOpenTextDocumentNotification = exports.TextDocumentSyncKind = exports.TelemetryEventNotification = exports.LogMessageNotification = exports.ShowMessageRequest = exports.ShowMessageNotification = exports.MessageType = exports.DidChangeConfigurationNotification = exports.ExitNotification = exports.ShutdownRequest = exports.InitializedNotification = exports.InitializeErrorCodes = exports.InitializeRequest = exports.WorkDoneProgressOptions = exports.TextDocumentRegistrationOptions = exports.StaticRegistrationOptions = exports.PositionEncodingKind = exports.FailureHandlingKind = exports.ResourceOperationKind = exports.UnregistrationRequest = exports.RegistrationRequest = exports.DocumentSelector = exports.NotebookCellTextDocumentFilter = exports.NotebookDocumentFilter = exports.TextDocumentFilter = void 0;
    exports.MonikerRequest = exports.MonikerKind = exports.UniquenessLevel = exports.WillDeleteFilesRequest = exports.DidDeleteFilesNotification = exports.WillRenameFilesRequest = exports.DidRenameFilesNotification = exports.WillCreateFilesRequest = exports.DidCreateFilesNotification = exports.FileOperationPatternKind = exports.LinkedEditingRangeRequest = exports.ShowDocumentRequest = exports.SemanticTokensRegistrationType = exports.SemanticTokensRefreshRequest = exports.SemanticTokensRangeRequest = exports.SemanticTokensDeltaRequest = exports.SemanticTokensRequest = exports.TokenFormat = exports.CallHierarchyPrepareRequest = exports.CallHierarchyOutgoingCallsRequest = exports.CallHierarchyIncomingCallsRequest = exports.WorkDoneProgressCancelNotification = exports.WorkDoneProgressCreateRequest = exports.WorkDoneProgress = exports.SelectionRangeRequest = exports.DeclarationRequest = exports.FoldingRangeRefreshRequest = exports.FoldingRangeRequest = exports.ColorPresentationRequest = exports.DocumentColorRequest = exports.ConfigurationRequest = exports.DidChangeWorkspaceFoldersNotification = exports.WorkspaceFoldersRequest = exports.TypeDefinitionRequest = exports.ImplementationRequest = exports.ApplyWorkspaceEditRequest = exports.ExecuteCommandRequest = exports.PrepareRenameRequest = exports.RenameRequest = exports.PrepareSupportDefaultBehavior = exports.DocumentOnTypeFormattingRequest = exports.DocumentRangesFormattingRequest = exports.DocumentRangeFormattingRequest = exports.DocumentFormattingRequest = exports.DocumentLinkResolveRequest = exports.DocumentLinkRequest = exports.CodeLensRefreshRequest = exports.CodeLensResolveRequest = exports.CodeLensRequest = exports.WorkspaceSymbolResolveRequest = void 0;
    exports.InlineCompletionRequest = exports.DidCloseNotebookDocumentNotification = exports.DidSaveNotebookDocumentNotification = exports.DidChangeNotebookDocumentNotification = exports.NotebookCellArrayChange = exports.DidOpenNotebookDocumentNotification = exports.NotebookDocumentSyncRegistrationType = exports.NotebookDocument = exports.NotebookCell = exports.ExecutionSummary = exports.NotebookCellKind = exports.DiagnosticRefreshRequest = exports.WorkspaceDiagnosticRequest = exports.DocumentDiagnosticRequest = exports.DocumentDiagnosticReportKind = exports.DiagnosticServerCancellationData = exports.InlayHintRefreshRequest = exports.InlayHintResolveRequest = exports.InlayHintRequest = exports.InlineValueRefreshRequest = exports.InlineValueRequest = exports.TypeHierarchySupertypesRequest = exports.TypeHierarchySubtypesRequest = exports.TypeHierarchyPrepareRequest = void 0;
    var messages_1 = require_messages2();
    var vscode_languageserver_types_1 = require_main2();
    var Is = require_is3();
    var protocol_implementation_1 = require_protocol_implementation();
    Object.defineProperty(exports, "ImplementationRequest", { enumerable: true, get: function() {
      return protocol_implementation_1.ImplementationRequest;
    } });
    var protocol_typeDefinition_1 = require_protocol_typeDefinition();
    Object.defineProperty(exports, "TypeDefinitionRequest", { enumerable: true, get: function() {
      return protocol_typeDefinition_1.TypeDefinitionRequest;
    } });
    var protocol_workspaceFolder_1 = require_protocol_workspaceFolder();
    Object.defineProperty(exports, "WorkspaceFoldersRequest", { enumerable: true, get: function() {
      return protocol_workspaceFolder_1.WorkspaceFoldersRequest;
    } });
    Object.defineProperty(exports, "DidChangeWorkspaceFoldersNotification", { enumerable: true, get: function() {
      return protocol_workspaceFolder_1.DidChangeWorkspaceFoldersNotification;
    } });
    var protocol_configuration_1 = require_protocol_configuration();
    Object.defineProperty(exports, "ConfigurationRequest", { enumerable: true, get: function() {
      return protocol_configuration_1.ConfigurationRequest;
    } });
    var protocol_colorProvider_1 = require_protocol_colorProvider();
    Object.defineProperty(exports, "DocumentColorRequest", { enumerable: true, get: function() {
      return protocol_colorProvider_1.DocumentColorRequest;
    } });
    Object.defineProperty(exports, "ColorPresentationRequest", { enumerable: true, get: function() {
      return protocol_colorProvider_1.ColorPresentationRequest;
    } });
    var protocol_foldingRange_1 = require_protocol_foldingRange();
    Object.defineProperty(exports, "FoldingRangeRequest", { enumerable: true, get: function() {
      return protocol_foldingRange_1.FoldingRangeRequest;
    } });
    Object.defineProperty(exports, "FoldingRangeRefreshRequest", { enumerable: true, get: function() {
      return protocol_foldingRange_1.FoldingRangeRefreshRequest;
    } });
    var protocol_declaration_1 = require_protocol_declaration();
    Object.defineProperty(exports, "DeclarationRequest", { enumerable: true, get: function() {
      return protocol_declaration_1.DeclarationRequest;
    } });
    var protocol_selectionRange_1 = require_protocol_selectionRange();
    Object.defineProperty(exports, "SelectionRangeRequest", { enumerable: true, get: function() {
      return protocol_selectionRange_1.SelectionRangeRequest;
    } });
    var protocol_progress_1 = require_protocol_progress();
    Object.defineProperty(exports, "WorkDoneProgress", { enumerable: true, get: function() {
      return protocol_progress_1.WorkDoneProgress;
    } });
    Object.defineProperty(exports, "WorkDoneProgressCreateRequest", { enumerable: true, get: function() {
      return protocol_progress_1.WorkDoneProgressCreateRequest;
    } });
    Object.defineProperty(exports, "WorkDoneProgressCancelNotification", { enumerable: true, get: function() {
      return protocol_progress_1.WorkDoneProgressCancelNotification;
    } });
    var protocol_callHierarchy_1 = require_protocol_callHierarchy();
    Object.defineProperty(exports, "CallHierarchyIncomingCallsRequest", { enumerable: true, get: function() {
      return protocol_callHierarchy_1.CallHierarchyIncomingCallsRequest;
    } });
    Object.defineProperty(exports, "CallHierarchyOutgoingCallsRequest", { enumerable: true, get: function() {
      return protocol_callHierarchy_1.CallHierarchyOutgoingCallsRequest;
    } });
    Object.defineProperty(exports, "CallHierarchyPrepareRequest", { enumerable: true, get: function() {
      return protocol_callHierarchy_1.CallHierarchyPrepareRequest;
    } });
    var protocol_semanticTokens_1 = require_protocol_semanticTokens();
    Object.defineProperty(exports, "TokenFormat", { enumerable: true, get: function() {
      return protocol_semanticTokens_1.TokenFormat;
    } });
    Object.defineProperty(exports, "SemanticTokensRequest", { enumerable: true, get: function() {
      return protocol_semanticTokens_1.SemanticTokensRequest;
    } });
    Object.defineProperty(exports, "SemanticTokensDeltaRequest", { enumerable: true, get: function() {
      return protocol_semanticTokens_1.SemanticTokensDeltaRequest;
    } });
    Object.defineProperty(exports, "SemanticTokensRangeRequest", { enumerable: true, get: function() {
      return protocol_semanticTokens_1.SemanticTokensRangeRequest;
    } });
    Object.defineProperty(exports, "SemanticTokensRefreshRequest", { enumerable: true, get: function() {
      return protocol_semanticTokens_1.SemanticTokensRefreshRequest;
    } });
    Object.defineProperty(exports, "SemanticTokensRegistrationType", { enumerable: true, get: function() {
      return protocol_semanticTokens_1.SemanticTokensRegistrationType;
    } });
    var protocol_showDocument_1 = require_protocol_showDocument();
    Object.defineProperty(exports, "ShowDocumentRequest", { enumerable: true, get: function() {
      return protocol_showDocument_1.ShowDocumentRequest;
    } });
    var protocol_linkedEditingRange_1 = require_protocol_linkedEditingRange();
    Object.defineProperty(exports, "LinkedEditingRangeRequest", { enumerable: true, get: function() {
      return protocol_linkedEditingRange_1.LinkedEditingRangeRequest;
    } });
    var protocol_fileOperations_1 = require_protocol_fileOperations();
    Object.defineProperty(exports, "FileOperationPatternKind", { enumerable: true, get: function() {
      return protocol_fileOperations_1.FileOperationPatternKind;
    } });
    Object.defineProperty(exports, "DidCreateFilesNotification", { enumerable: true, get: function() {
      return protocol_fileOperations_1.DidCreateFilesNotification;
    } });
    Object.defineProperty(exports, "WillCreateFilesRequest", { enumerable: true, get: function() {
      return protocol_fileOperations_1.WillCreateFilesRequest;
    } });
    Object.defineProperty(exports, "DidRenameFilesNotification", { enumerable: true, get: function() {
      return protocol_fileOperations_1.DidRenameFilesNotification;
    } });
    Object.defineProperty(exports, "WillRenameFilesRequest", { enumerable: true, get: function() {
      return protocol_fileOperations_1.WillRenameFilesRequest;
    } });
    Object.defineProperty(exports, "DidDeleteFilesNotification", { enumerable: true, get: function() {
      return protocol_fileOperations_1.DidDeleteFilesNotification;
    } });
    Object.defineProperty(exports, "WillDeleteFilesRequest", { enumerable: true, get: function() {
      return protocol_fileOperations_1.WillDeleteFilesRequest;
    } });
    var protocol_moniker_1 = require_protocol_moniker();
    Object.defineProperty(exports, "UniquenessLevel", { enumerable: true, get: function() {
      return protocol_moniker_1.UniquenessLevel;
    } });
    Object.defineProperty(exports, "MonikerKind", { enumerable: true, get: function() {
      return protocol_moniker_1.MonikerKind;
    } });
    Object.defineProperty(exports, "MonikerRequest", { enumerable: true, get: function() {
      return protocol_moniker_1.MonikerRequest;
    } });
    var protocol_typeHierarchy_1 = require_protocol_typeHierarchy();
    Object.defineProperty(exports, "TypeHierarchyPrepareRequest", { enumerable: true, get: function() {
      return protocol_typeHierarchy_1.TypeHierarchyPrepareRequest;
    } });
    Object.defineProperty(exports, "TypeHierarchySubtypesRequest", { enumerable: true, get: function() {
      return protocol_typeHierarchy_1.TypeHierarchySubtypesRequest;
    } });
    Object.defineProperty(exports, "TypeHierarchySupertypesRequest", { enumerable: true, get: function() {
      return protocol_typeHierarchy_1.TypeHierarchySupertypesRequest;
    } });
    var protocol_inlineValue_1 = require_protocol_inlineValue();
    Object.defineProperty(exports, "InlineValueRequest", { enumerable: true, get: function() {
      return protocol_inlineValue_1.InlineValueRequest;
    } });
    Object.defineProperty(exports, "InlineValueRefreshRequest", { enumerable: true, get: function() {
      return protocol_inlineValue_1.InlineValueRefreshRequest;
    } });
    var protocol_inlayHint_1 = require_protocol_inlayHint();
    Object.defineProperty(exports, "InlayHintRequest", { enumerable: true, get: function() {
      return protocol_inlayHint_1.InlayHintRequest;
    } });
    Object.defineProperty(exports, "InlayHintResolveRequest", { enumerable: true, get: function() {
      return protocol_inlayHint_1.InlayHintResolveRequest;
    } });
    Object.defineProperty(exports, "InlayHintRefreshRequest", { enumerable: true, get: function() {
      return protocol_inlayHint_1.InlayHintRefreshRequest;
    } });
    var protocol_diagnostic_1 = require_protocol_diagnostic();
    Object.defineProperty(exports, "DiagnosticServerCancellationData", { enumerable: true, get: function() {
      return protocol_diagnostic_1.DiagnosticServerCancellationData;
    } });
    Object.defineProperty(exports, "DocumentDiagnosticReportKind", { enumerable: true, get: function() {
      return protocol_diagnostic_1.DocumentDiagnosticReportKind;
    } });
    Object.defineProperty(exports, "DocumentDiagnosticRequest", { enumerable: true, get: function() {
      return protocol_diagnostic_1.DocumentDiagnosticRequest;
    } });
    Object.defineProperty(exports, "WorkspaceDiagnosticRequest", { enumerable: true, get: function() {
      return protocol_diagnostic_1.WorkspaceDiagnosticRequest;
    } });
    Object.defineProperty(exports, "DiagnosticRefreshRequest", { enumerable: true, get: function() {
      return protocol_diagnostic_1.DiagnosticRefreshRequest;
    } });
    var protocol_notebook_1 = require_protocol_notebook();
    Object.defineProperty(exports, "NotebookCellKind", { enumerable: true, get: function() {
      return protocol_notebook_1.NotebookCellKind;
    } });
    Object.defineProperty(exports, "ExecutionSummary", { enumerable: true, get: function() {
      return protocol_notebook_1.ExecutionSummary;
    } });
    Object.defineProperty(exports, "NotebookCell", { enumerable: true, get: function() {
      return protocol_notebook_1.NotebookCell;
    } });
    Object.defineProperty(exports, "NotebookDocument", { enumerable: true, get: function() {
      return protocol_notebook_1.NotebookDocument;
    } });
    Object.defineProperty(exports, "NotebookDocumentSyncRegistrationType", { enumerable: true, get: function() {
      return protocol_notebook_1.NotebookDocumentSyncRegistrationType;
    } });
    Object.defineProperty(exports, "DidOpenNotebookDocumentNotification", { enumerable: true, get: function() {
      return protocol_notebook_1.DidOpenNotebookDocumentNotification;
    } });
    Object.defineProperty(exports, "NotebookCellArrayChange", { enumerable: true, get: function() {
      return protocol_notebook_1.NotebookCellArrayChange;
    } });
    Object.defineProperty(exports, "DidChangeNotebookDocumentNotification", { enumerable: true, get: function() {
      return protocol_notebook_1.DidChangeNotebookDocumentNotification;
    } });
    Object.defineProperty(exports, "DidSaveNotebookDocumentNotification", { enumerable: true, get: function() {
      return protocol_notebook_1.DidSaveNotebookDocumentNotification;
    } });
    Object.defineProperty(exports, "DidCloseNotebookDocumentNotification", { enumerable: true, get: function() {
      return protocol_notebook_1.DidCloseNotebookDocumentNotification;
    } });
    var protocol_inlineCompletion_1 = require_protocol_inlineCompletion();
    Object.defineProperty(exports, "InlineCompletionRequest", { enumerable: true, get: function() {
      return protocol_inlineCompletion_1.InlineCompletionRequest;
    } });
    var TextDocumentFilter;
    (function(TextDocumentFilter2) {
      function is(value) {
        const candidate = value;
        return Is.string(candidate) || (Is.string(candidate.language) || Is.string(candidate.scheme) || Is.string(candidate.pattern));
      }
      TextDocumentFilter2.is = is;
    })(TextDocumentFilter || (exports.TextDocumentFilter = TextDocumentFilter = {}));
    var NotebookDocumentFilter;
    (function(NotebookDocumentFilter2) {
      function is(value) {
        const candidate = value;
        return Is.objectLiteral(candidate) && (Is.string(candidate.notebookType) || Is.string(candidate.scheme) || Is.string(candidate.pattern));
      }
      NotebookDocumentFilter2.is = is;
    })(NotebookDocumentFilter || (exports.NotebookDocumentFilter = NotebookDocumentFilter = {}));
    var NotebookCellTextDocumentFilter;
    (function(NotebookCellTextDocumentFilter2) {
      function is(value) {
        const candidate = value;
        return Is.objectLiteral(candidate) && (Is.string(candidate.notebook) || NotebookDocumentFilter.is(candidate.notebook)) && (candidate.language === void 0 || Is.string(candidate.language));
      }
      NotebookCellTextDocumentFilter2.is = is;
    })(NotebookCellTextDocumentFilter || (exports.NotebookCellTextDocumentFilter = NotebookCellTextDocumentFilter = {}));
    var DocumentSelector;
    (function(DocumentSelector2) {
      function is(value) {
        if (!Array.isArray(value)) {
          return false;
        }
        for (let elem of value) {
          if (!Is.string(elem) && !TextDocumentFilter.is(elem) && !NotebookCellTextDocumentFilter.is(elem)) {
            return false;
          }
        }
        return true;
      }
      DocumentSelector2.is = is;
    })(DocumentSelector || (exports.DocumentSelector = DocumentSelector = {}));
    var RegistrationRequest;
    (function(RegistrationRequest2) {
      RegistrationRequest2.method = "client/registerCapability";
      RegistrationRequest2.messageDirection = messages_1.MessageDirection.serverToClient;
      RegistrationRequest2.type = new messages_1.ProtocolRequestType(RegistrationRequest2.method);
    })(RegistrationRequest || (exports.RegistrationRequest = RegistrationRequest = {}));
    var UnregistrationRequest;
    (function(UnregistrationRequest2) {
      UnregistrationRequest2.method = "client/unregisterCapability";
      UnregistrationRequest2.messageDirection = messages_1.MessageDirection.serverToClient;
      UnregistrationRequest2.type = new messages_1.ProtocolRequestType(UnregistrationRequest2.method);
    })(UnregistrationRequest || (exports.UnregistrationRequest = UnregistrationRequest = {}));
    var ResourceOperationKind;
    (function(ResourceOperationKind2) {
      ResourceOperationKind2.Create = "create";
      ResourceOperationKind2.Rename = "rename";
      ResourceOperationKind2.Delete = "delete";
    })(ResourceOperationKind || (exports.ResourceOperationKind = ResourceOperationKind = {}));
    var FailureHandlingKind;
    (function(FailureHandlingKind2) {
      FailureHandlingKind2.Abort = "abort";
      FailureHandlingKind2.Transactional = "transactional";
      FailureHandlingKind2.TextOnlyTransactional = "textOnlyTransactional";
      FailureHandlingKind2.Undo = "undo";
    })(FailureHandlingKind || (exports.FailureHandlingKind = FailureHandlingKind = {}));
    var PositionEncodingKind;
    (function(PositionEncodingKind2) {
      PositionEncodingKind2.UTF8 = "utf-8";
      PositionEncodingKind2.UTF16 = "utf-16";
      PositionEncodingKind2.UTF32 = "utf-32";
    })(PositionEncodingKind || (exports.PositionEncodingKind = PositionEncodingKind = {}));
    var StaticRegistrationOptions;
    (function(StaticRegistrationOptions2) {
      function hasId(value) {
        const candidate = value;
        return candidate && Is.string(candidate.id) && candidate.id.length > 0;
      }
      StaticRegistrationOptions2.hasId = hasId;
    })(StaticRegistrationOptions || (exports.StaticRegistrationOptions = StaticRegistrationOptions = {}));
    var TextDocumentRegistrationOptions;
    (function(TextDocumentRegistrationOptions2) {
      function is(value) {
        const candidate = value;
        return candidate && (candidate.documentSelector === null || DocumentSelector.is(candidate.documentSelector));
      }
      TextDocumentRegistrationOptions2.is = is;
    })(TextDocumentRegistrationOptions || (exports.TextDocumentRegistrationOptions = TextDocumentRegistrationOptions = {}));
    var WorkDoneProgressOptions;
    (function(WorkDoneProgressOptions2) {
      function is(value) {
        const candidate = value;
        return Is.objectLiteral(candidate) && (candidate.workDoneProgress === void 0 || Is.boolean(candidate.workDoneProgress));
      }
      WorkDoneProgressOptions2.is = is;
      function hasWorkDoneProgress(value) {
        const candidate = value;
        return candidate && Is.boolean(candidate.workDoneProgress);
      }
      WorkDoneProgressOptions2.hasWorkDoneProgress = hasWorkDoneProgress;
    })(WorkDoneProgressOptions || (exports.WorkDoneProgressOptions = WorkDoneProgressOptions = {}));
    var InitializeRequest;
    (function(InitializeRequest2) {
      InitializeRequest2.method = "initialize";
      InitializeRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      InitializeRequest2.type = new messages_1.ProtocolRequestType(InitializeRequest2.method);
    })(InitializeRequest || (exports.InitializeRequest = InitializeRequest = {}));
    var InitializeErrorCodes;
    (function(InitializeErrorCodes2) {
      InitializeErrorCodes2.unknownProtocolVersion = 1;
    })(InitializeErrorCodes || (exports.InitializeErrorCodes = InitializeErrorCodes = {}));
    var InitializedNotification;
    (function(InitializedNotification2) {
      InitializedNotification2.method = "initialized";
      InitializedNotification2.messageDirection = messages_1.MessageDirection.clientToServer;
      InitializedNotification2.type = new messages_1.ProtocolNotificationType(InitializedNotification2.method);
    })(InitializedNotification || (exports.InitializedNotification = InitializedNotification = {}));
    var ShutdownRequest;
    (function(ShutdownRequest2) {
      ShutdownRequest2.method = "shutdown";
      ShutdownRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      ShutdownRequest2.type = new messages_1.ProtocolRequestType0(ShutdownRequest2.method);
    })(ShutdownRequest || (exports.ShutdownRequest = ShutdownRequest = {}));
    var ExitNotification;
    (function(ExitNotification2) {
      ExitNotification2.method = "exit";
      ExitNotification2.messageDirection = messages_1.MessageDirection.clientToServer;
      ExitNotification2.type = new messages_1.ProtocolNotificationType0(ExitNotification2.method);
    })(ExitNotification || (exports.ExitNotification = ExitNotification = {}));
    var DidChangeConfigurationNotification;
    (function(DidChangeConfigurationNotification2) {
      DidChangeConfigurationNotification2.method = "workspace/didChangeConfiguration";
      DidChangeConfigurationNotification2.messageDirection = messages_1.MessageDirection.clientToServer;
      DidChangeConfigurationNotification2.type = new messages_1.ProtocolNotificationType(DidChangeConfigurationNotification2.method);
    })(DidChangeConfigurationNotification || (exports.DidChangeConfigurationNotification = DidChangeConfigurationNotification = {}));
    var MessageType;
    (function(MessageType2) {
      MessageType2.Error = 1;
      MessageType2.Warning = 2;
      MessageType2.Info = 3;
      MessageType2.Log = 4;
      MessageType2.Debug = 5;
    })(MessageType || (exports.MessageType = MessageType = {}));
    var ShowMessageNotification;
    (function(ShowMessageNotification2) {
      ShowMessageNotification2.method = "window/showMessage";
      ShowMessageNotification2.messageDirection = messages_1.MessageDirection.serverToClient;
      ShowMessageNotification2.type = new messages_1.ProtocolNotificationType(ShowMessageNotification2.method);
    })(ShowMessageNotification || (exports.ShowMessageNotification = ShowMessageNotification = {}));
    var ShowMessageRequest;
    (function(ShowMessageRequest2) {
      ShowMessageRequest2.method = "window/showMessageRequest";
      ShowMessageRequest2.messageDirection = messages_1.MessageDirection.serverToClient;
      ShowMessageRequest2.type = new messages_1.ProtocolRequestType(ShowMessageRequest2.method);
    })(ShowMessageRequest || (exports.ShowMessageRequest = ShowMessageRequest = {}));
    var LogMessageNotification;
    (function(LogMessageNotification2) {
      LogMessageNotification2.method = "window/logMessage";
      LogMessageNotification2.messageDirection = messages_1.MessageDirection.serverToClient;
      LogMessageNotification2.type = new messages_1.ProtocolNotificationType(LogMessageNotification2.method);
    })(LogMessageNotification || (exports.LogMessageNotification = LogMessageNotification = {}));
    var TelemetryEventNotification;
    (function(TelemetryEventNotification2) {
      TelemetryEventNotification2.method = "telemetry/event";
      TelemetryEventNotification2.messageDirection = messages_1.MessageDirection.serverToClient;
      TelemetryEventNotification2.type = new messages_1.ProtocolNotificationType(TelemetryEventNotification2.method);
    })(TelemetryEventNotification || (exports.TelemetryEventNotification = TelemetryEventNotification = {}));
    var TextDocumentSyncKind2;
    (function(TextDocumentSyncKind3) {
      TextDocumentSyncKind3.None = 0;
      TextDocumentSyncKind3.Full = 1;
      TextDocumentSyncKind3.Incremental = 2;
    })(TextDocumentSyncKind2 || (exports.TextDocumentSyncKind = TextDocumentSyncKind2 = {}));
    var DidOpenTextDocumentNotification;
    (function(DidOpenTextDocumentNotification2) {
      DidOpenTextDocumentNotification2.method = "textDocument/didOpen";
      DidOpenTextDocumentNotification2.messageDirection = messages_1.MessageDirection.clientToServer;
      DidOpenTextDocumentNotification2.type = new messages_1.ProtocolNotificationType(DidOpenTextDocumentNotification2.method);
    })(DidOpenTextDocumentNotification || (exports.DidOpenTextDocumentNotification = DidOpenTextDocumentNotification = {}));
    var TextDocumentContentChangeEvent;
    (function(TextDocumentContentChangeEvent2) {
      function isIncremental(event) {
        let candidate = event;
        return candidate !== void 0 && candidate !== null && typeof candidate.text === "string" && candidate.range !== void 0 && (candidate.rangeLength === void 0 || typeof candidate.rangeLength === "number");
      }
      TextDocumentContentChangeEvent2.isIncremental = isIncremental;
      function isFull(event) {
        let candidate = event;
        return candidate !== void 0 && candidate !== null && typeof candidate.text === "string" && candidate.range === void 0 && candidate.rangeLength === void 0;
      }
      TextDocumentContentChangeEvent2.isFull = isFull;
    })(TextDocumentContentChangeEvent || (exports.TextDocumentContentChangeEvent = TextDocumentContentChangeEvent = {}));
    var DidChangeTextDocumentNotification;
    (function(DidChangeTextDocumentNotification2) {
      DidChangeTextDocumentNotification2.method = "textDocument/didChange";
      DidChangeTextDocumentNotification2.messageDirection = messages_1.MessageDirection.clientToServer;
      DidChangeTextDocumentNotification2.type = new messages_1.ProtocolNotificationType(DidChangeTextDocumentNotification2.method);
    })(DidChangeTextDocumentNotification || (exports.DidChangeTextDocumentNotification = DidChangeTextDocumentNotification = {}));
    var DidCloseTextDocumentNotification;
    (function(DidCloseTextDocumentNotification2) {
      DidCloseTextDocumentNotification2.method = "textDocument/didClose";
      DidCloseTextDocumentNotification2.messageDirection = messages_1.MessageDirection.clientToServer;
      DidCloseTextDocumentNotification2.type = new messages_1.ProtocolNotificationType(DidCloseTextDocumentNotification2.method);
    })(DidCloseTextDocumentNotification || (exports.DidCloseTextDocumentNotification = DidCloseTextDocumentNotification = {}));
    var DidSaveTextDocumentNotification;
    (function(DidSaveTextDocumentNotification2) {
      DidSaveTextDocumentNotification2.method = "textDocument/didSave";
      DidSaveTextDocumentNotification2.messageDirection = messages_1.MessageDirection.clientToServer;
      DidSaveTextDocumentNotification2.type = new messages_1.ProtocolNotificationType(DidSaveTextDocumentNotification2.method);
    })(DidSaveTextDocumentNotification || (exports.DidSaveTextDocumentNotification = DidSaveTextDocumentNotification = {}));
    var TextDocumentSaveReason;
    (function(TextDocumentSaveReason2) {
      TextDocumentSaveReason2.Manual = 1;
      TextDocumentSaveReason2.AfterDelay = 2;
      TextDocumentSaveReason2.FocusOut = 3;
    })(TextDocumentSaveReason || (exports.TextDocumentSaveReason = TextDocumentSaveReason = {}));
    var WillSaveTextDocumentNotification;
    (function(WillSaveTextDocumentNotification2) {
      WillSaveTextDocumentNotification2.method = "textDocument/willSave";
      WillSaveTextDocumentNotification2.messageDirection = messages_1.MessageDirection.clientToServer;
      WillSaveTextDocumentNotification2.type = new messages_1.ProtocolNotificationType(WillSaveTextDocumentNotification2.method);
    })(WillSaveTextDocumentNotification || (exports.WillSaveTextDocumentNotification = WillSaveTextDocumentNotification = {}));
    var WillSaveTextDocumentWaitUntilRequest;
    (function(WillSaveTextDocumentWaitUntilRequest2) {
      WillSaveTextDocumentWaitUntilRequest2.method = "textDocument/willSaveWaitUntil";
      WillSaveTextDocumentWaitUntilRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      WillSaveTextDocumentWaitUntilRequest2.type = new messages_1.ProtocolRequestType(WillSaveTextDocumentWaitUntilRequest2.method);
    })(WillSaveTextDocumentWaitUntilRequest || (exports.WillSaveTextDocumentWaitUntilRequest = WillSaveTextDocumentWaitUntilRequest = {}));
    var DidChangeWatchedFilesNotification;
    (function(DidChangeWatchedFilesNotification2) {
      DidChangeWatchedFilesNotification2.method = "workspace/didChangeWatchedFiles";
      DidChangeWatchedFilesNotification2.messageDirection = messages_1.MessageDirection.clientToServer;
      DidChangeWatchedFilesNotification2.type = new messages_1.ProtocolNotificationType(DidChangeWatchedFilesNotification2.method);
    })(DidChangeWatchedFilesNotification || (exports.DidChangeWatchedFilesNotification = DidChangeWatchedFilesNotification = {}));
    var FileChangeType2;
    (function(FileChangeType3) {
      FileChangeType3.Created = 1;
      FileChangeType3.Changed = 2;
      FileChangeType3.Deleted = 3;
    })(FileChangeType2 || (exports.FileChangeType = FileChangeType2 = {}));
    var RelativePattern;
    (function(RelativePattern2) {
      function is(value) {
        const candidate = value;
        return Is.objectLiteral(candidate) && (vscode_languageserver_types_1.URI.is(candidate.baseUri) || vscode_languageserver_types_1.WorkspaceFolder.is(candidate.baseUri)) && Is.string(candidate.pattern);
      }
      RelativePattern2.is = is;
    })(RelativePattern || (exports.RelativePattern = RelativePattern = {}));
    var WatchKind;
    (function(WatchKind2) {
      WatchKind2.Create = 1;
      WatchKind2.Change = 2;
      WatchKind2.Delete = 4;
    })(WatchKind || (exports.WatchKind = WatchKind = {}));
    var PublishDiagnosticsNotification;
    (function(PublishDiagnosticsNotification2) {
      PublishDiagnosticsNotification2.method = "textDocument/publishDiagnostics";
      PublishDiagnosticsNotification2.messageDirection = messages_1.MessageDirection.serverToClient;
      PublishDiagnosticsNotification2.type = new messages_1.ProtocolNotificationType(PublishDiagnosticsNotification2.method);
    })(PublishDiagnosticsNotification || (exports.PublishDiagnosticsNotification = PublishDiagnosticsNotification = {}));
    var CompletionTriggerKind2;
    (function(CompletionTriggerKind3) {
      CompletionTriggerKind3.Invoked = 1;
      CompletionTriggerKind3.TriggerCharacter = 2;
      CompletionTriggerKind3.TriggerForIncompleteCompletions = 3;
    })(CompletionTriggerKind2 || (exports.CompletionTriggerKind = CompletionTriggerKind2 = {}));
    var CompletionRequest;
    (function(CompletionRequest2) {
      CompletionRequest2.method = "textDocument/completion";
      CompletionRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      CompletionRequest2.type = new messages_1.ProtocolRequestType(CompletionRequest2.method);
    })(CompletionRequest || (exports.CompletionRequest = CompletionRequest = {}));
    var CompletionResolveRequest;
    (function(CompletionResolveRequest2) {
      CompletionResolveRequest2.method = "completionItem/resolve";
      CompletionResolveRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      CompletionResolveRequest2.type = new messages_1.ProtocolRequestType(CompletionResolveRequest2.method);
    })(CompletionResolveRequest || (exports.CompletionResolveRequest = CompletionResolveRequest = {}));
    var HoverRequest;
    (function(HoverRequest2) {
      HoverRequest2.method = "textDocument/hover";
      HoverRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      HoverRequest2.type = new messages_1.ProtocolRequestType(HoverRequest2.method);
    })(HoverRequest || (exports.HoverRequest = HoverRequest = {}));
    var SignatureHelpTriggerKind;
    (function(SignatureHelpTriggerKind2) {
      SignatureHelpTriggerKind2.Invoked = 1;
      SignatureHelpTriggerKind2.TriggerCharacter = 2;
      SignatureHelpTriggerKind2.ContentChange = 3;
    })(SignatureHelpTriggerKind || (exports.SignatureHelpTriggerKind = SignatureHelpTriggerKind = {}));
    var SignatureHelpRequest;
    (function(SignatureHelpRequest2) {
      SignatureHelpRequest2.method = "textDocument/signatureHelp";
      SignatureHelpRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      SignatureHelpRequest2.type = new messages_1.ProtocolRequestType(SignatureHelpRequest2.method);
    })(SignatureHelpRequest || (exports.SignatureHelpRequest = SignatureHelpRequest = {}));
    var DefinitionRequest;
    (function(DefinitionRequest2) {
      DefinitionRequest2.method = "textDocument/definition";
      DefinitionRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      DefinitionRequest2.type = new messages_1.ProtocolRequestType(DefinitionRequest2.method);
    })(DefinitionRequest || (exports.DefinitionRequest = DefinitionRequest = {}));
    var ReferencesRequest;
    (function(ReferencesRequest2) {
      ReferencesRequest2.method = "textDocument/references";
      ReferencesRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      ReferencesRequest2.type = new messages_1.ProtocolRequestType(ReferencesRequest2.method);
    })(ReferencesRequest || (exports.ReferencesRequest = ReferencesRequest = {}));
    var DocumentHighlightRequest;
    (function(DocumentHighlightRequest2) {
      DocumentHighlightRequest2.method = "textDocument/documentHighlight";
      DocumentHighlightRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      DocumentHighlightRequest2.type = new messages_1.ProtocolRequestType(DocumentHighlightRequest2.method);
    })(DocumentHighlightRequest || (exports.DocumentHighlightRequest = DocumentHighlightRequest = {}));
    var DocumentSymbolRequest;
    (function(DocumentSymbolRequest2) {
      DocumentSymbolRequest2.method = "textDocument/documentSymbol";
      DocumentSymbolRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      DocumentSymbolRequest2.type = new messages_1.ProtocolRequestType(DocumentSymbolRequest2.method);
    })(DocumentSymbolRequest || (exports.DocumentSymbolRequest = DocumentSymbolRequest = {}));
    var CodeActionRequest;
    (function(CodeActionRequest2) {
      CodeActionRequest2.method = "textDocument/codeAction";
      CodeActionRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      CodeActionRequest2.type = new messages_1.ProtocolRequestType(CodeActionRequest2.method);
    })(CodeActionRequest || (exports.CodeActionRequest = CodeActionRequest = {}));
    var CodeActionResolveRequest;
    (function(CodeActionResolveRequest2) {
      CodeActionResolveRequest2.method = "codeAction/resolve";
      CodeActionResolveRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      CodeActionResolveRequest2.type = new messages_1.ProtocolRequestType(CodeActionResolveRequest2.method);
    })(CodeActionResolveRequest || (exports.CodeActionResolveRequest = CodeActionResolveRequest = {}));
    var WorkspaceSymbolRequest;
    (function(WorkspaceSymbolRequest2) {
      WorkspaceSymbolRequest2.method = "workspace/symbol";
      WorkspaceSymbolRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      WorkspaceSymbolRequest2.type = new messages_1.ProtocolRequestType(WorkspaceSymbolRequest2.method);
    })(WorkspaceSymbolRequest || (exports.WorkspaceSymbolRequest = WorkspaceSymbolRequest = {}));
    var WorkspaceSymbolResolveRequest;
    (function(WorkspaceSymbolResolveRequest2) {
      WorkspaceSymbolResolveRequest2.method = "workspaceSymbol/resolve";
      WorkspaceSymbolResolveRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      WorkspaceSymbolResolveRequest2.type = new messages_1.ProtocolRequestType(WorkspaceSymbolResolveRequest2.method);
    })(WorkspaceSymbolResolveRequest || (exports.WorkspaceSymbolResolveRequest = WorkspaceSymbolResolveRequest = {}));
    var CodeLensRequest;
    (function(CodeLensRequest2) {
      CodeLensRequest2.method = "textDocument/codeLens";
      CodeLensRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      CodeLensRequest2.type = new messages_1.ProtocolRequestType(CodeLensRequest2.method);
    })(CodeLensRequest || (exports.CodeLensRequest = CodeLensRequest = {}));
    var CodeLensResolveRequest;
    (function(CodeLensResolveRequest2) {
      CodeLensResolveRequest2.method = "codeLens/resolve";
      CodeLensResolveRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      CodeLensResolveRequest2.type = new messages_1.ProtocolRequestType(CodeLensResolveRequest2.method);
    })(CodeLensResolveRequest || (exports.CodeLensResolveRequest = CodeLensResolveRequest = {}));
    var CodeLensRefreshRequest;
    (function(CodeLensRefreshRequest2) {
      CodeLensRefreshRequest2.method = `workspace/codeLens/refresh`;
      CodeLensRefreshRequest2.messageDirection = messages_1.MessageDirection.serverToClient;
      CodeLensRefreshRequest2.type = new messages_1.ProtocolRequestType0(CodeLensRefreshRequest2.method);
    })(CodeLensRefreshRequest || (exports.CodeLensRefreshRequest = CodeLensRefreshRequest = {}));
    var DocumentLinkRequest;
    (function(DocumentLinkRequest2) {
      DocumentLinkRequest2.method = "textDocument/documentLink";
      DocumentLinkRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      DocumentLinkRequest2.type = new messages_1.ProtocolRequestType(DocumentLinkRequest2.method);
    })(DocumentLinkRequest || (exports.DocumentLinkRequest = DocumentLinkRequest = {}));
    var DocumentLinkResolveRequest;
    (function(DocumentLinkResolveRequest2) {
      DocumentLinkResolveRequest2.method = "documentLink/resolve";
      DocumentLinkResolveRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      DocumentLinkResolveRequest2.type = new messages_1.ProtocolRequestType(DocumentLinkResolveRequest2.method);
    })(DocumentLinkResolveRequest || (exports.DocumentLinkResolveRequest = DocumentLinkResolveRequest = {}));
    var DocumentFormattingRequest;
    (function(DocumentFormattingRequest2) {
      DocumentFormattingRequest2.method = "textDocument/formatting";
      DocumentFormattingRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      DocumentFormattingRequest2.type = new messages_1.ProtocolRequestType(DocumentFormattingRequest2.method);
    })(DocumentFormattingRequest || (exports.DocumentFormattingRequest = DocumentFormattingRequest = {}));
    var DocumentRangeFormattingRequest;
    (function(DocumentRangeFormattingRequest2) {
      DocumentRangeFormattingRequest2.method = "textDocument/rangeFormatting";
      DocumentRangeFormattingRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      DocumentRangeFormattingRequest2.type = new messages_1.ProtocolRequestType(DocumentRangeFormattingRequest2.method);
    })(DocumentRangeFormattingRequest || (exports.DocumentRangeFormattingRequest = DocumentRangeFormattingRequest = {}));
    var DocumentRangesFormattingRequest;
    (function(DocumentRangesFormattingRequest2) {
      DocumentRangesFormattingRequest2.method = "textDocument/rangesFormatting";
      DocumentRangesFormattingRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      DocumentRangesFormattingRequest2.type = new messages_1.ProtocolRequestType(DocumentRangesFormattingRequest2.method);
    })(DocumentRangesFormattingRequest || (exports.DocumentRangesFormattingRequest = DocumentRangesFormattingRequest = {}));
    var DocumentOnTypeFormattingRequest;
    (function(DocumentOnTypeFormattingRequest2) {
      DocumentOnTypeFormattingRequest2.method = "textDocument/onTypeFormatting";
      DocumentOnTypeFormattingRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      DocumentOnTypeFormattingRequest2.type = new messages_1.ProtocolRequestType(DocumentOnTypeFormattingRequest2.method);
    })(DocumentOnTypeFormattingRequest || (exports.DocumentOnTypeFormattingRequest = DocumentOnTypeFormattingRequest = {}));
    var PrepareSupportDefaultBehavior;
    (function(PrepareSupportDefaultBehavior2) {
      PrepareSupportDefaultBehavior2.Identifier = 1;
    })(PrepareSupportDefaultBehavior || (exports.PrepareSupportDefaultBehavior = PrepareSupportDefaultBehavior = {}));
    var RenameRequest;
    (function(RenameRequest2) {
      RenameRequest2.method = "textDocument/rename";
      RenameRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      RenameRequest2.type = new messages_1.ProtocolRequestType(RenameRequest2.method);
    })(RenameRequest || (exports.RenameRequest = RenameRequest = {}));
    var PrepareRenameRequest;
    (function(PrepareRenameRequest2) {
      PrepareRenameRequest2.method = "textDocument/prepareRename";
      PrepareRenameRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      PrepareRenameRequest2.type = new messages_1.ProtocolRequestType(PrepareRenameRequest2.method);
    })(PrepareRenameRequest || (exports.PrepareRenameRequest = PrepareRenameRequest = {}));
    var ExecuteCommandRequest;
    (function(ExecuteCommandRequest2) {
      ExecuteCommandRequest2.method = "workspace/executeCommand";
      ExecuteCommandRequest2.messageDirection = messages_1.MessageDirection.clientToServer;
      ExecuteCommandRequest2.type = new messages_1.ProtocolRequestType(ExecuteCommandRequest2.method);
    })(ExecuteCommandRequest || (exports.ExecuteCommandRequest = ExecuteCommandRequest = {}));
    var ApplyWorkspaceEditRequest;
    (function(ApplyWorkspaceEditRequest2) {
      ApplyWorkspaceEditRequest2.method = "workspace/applyEdit";
      ApplyWorkspaceEditRequest2.messageDirection = messages_1.MessageDirection.serverToClient;
      ApplyWorkspaceEditRequest2.type = new messages_1.ProtocolRequestType("workspace/applyEdit");
    })(ApplyWorkspaceEditRequest || (exports.ApplyWorkspaceEditRequest = ApplyWorkspaceEditRequest = {}));
  }
});

// node_modules/vscode-languageserver-protocol/lib/common/connection.js
var require_connection2 = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/common/connection.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.createProtocolConnection = void 0;
    var vscode_jsonrpc_1 = require_main();
    function createProtocolConnection(input, output, logger, options) {
      if (vscode_jsonrpc_1.ConnectionStrategy.is(options)) {
        options = { connectionStrategy: options };
      }
      return (0, vscode_jsonrpc_1.createMessageConnection)(input, output, logger, options);
    }
    exports.createProtocolConnection = createProtocolConnection;
  }
});

// node_modules/vscode-languageserver-protocol/lib/common/api.js
var require_api2 = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/common/api.js"(exports) {
    "use strict";
    var __createBinding = exports && exports.__createBinding || (Object.create ? (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      var desc = Object.getOwnPropertyDescriptor(m, k);
      if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function() {
          return m[k];
        } };
      }
      Object.defineProperty(o, k2, desc);
    }) : (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o[k2] = m[k];
    }));
    var __exportStar = exports && exports.__exportStar || function(m, exports2) {
      for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports2, p)) __createBinding(exports2, m, p);
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.LSPErrorCodes = exports.createProtocolConnection = void 0;
    __exportStar(require_main(), exports);
    __exportStar(require_main2(), exports);
    __exportStar(require_messages2(), exports);
    __exportStar(require_protocol(), exports);
    var connection_1 = require_connection2();
    Object.defineProperty(exports, "createProtocolConnection", { enumerable: true, get: function() {
      return connection_1.createProtocolConnection;
    } });
    var LSPErrorCodes;
    (function(LSPErrorCodes2) {
      LSPErrorCodes2.lspReservedErrorRangeStart = -32899;
      LSPErrorCodes2.RequestFailed = -32803;
      LSPErrorCodes2.ServerCancelled = -32802;
      LSPErrorCodes2.ContentModified = -32801;
      LSPErrorCodes2.RequestCancelled = -32800;
      LSPErrorCodes2.lspReservedErrorRangeEnd = -32800;
    })(LSPErrorCodes || (exports.LSPErrorCodes = LSPErrorCodes = {}));
  }
});

// node_modules/vscode-languageserver-protocol/lib/node/main.js
var require_main3 = __commonJS({
  "node_modules/vscode-languageserver-protocol/lib/node/main.js"(exports) {
    "use strict";
    var __createBinding = exports && exports.__createBinding || (Object.create ? (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      var desc = Object.getOwnPropertyDescriptor(m, k);
      if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function() {
          return m[k];
        } };
      }
      Object.defineProperty(o, k2, desc);
    }) : (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o[k2] = m[k];
    }));
    var __exportStar = exports && exports.__exportStar || function(m, exports2) {
      for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports2, p)) __createBinding(exports2, m, p);
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.createProtocolConnection = void 0;
    var node_1 = require_node();
    __exportStar(require_node(), exports);
    __exportStar(require_api2(), exports);
    function createProtocolConnection(input, output, logger, options) {
      return (0, node_1.createMessageConnection)(input, output, logger, options);
    }
    exports.createProtocolConnection = createProtocolConnection;
  }
});

// node_modules/vscode-languageserver/lib/common/utils/uuid.js
var require_uuid = __commonJS({
  "node_modules/vscode-languageserver/lib/common/utils/uuid.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.generateUuid = exports.parse = exports.isUUID = exports.v4 = exports.empty = void 0;
    var ValueUUID = class {
      constructor(_value) {
        this._value = _value;
      }
      asHex() {
        return this._value;
      }
      equals(other) {
        return this.asHex() === other.asHex();
      }
    };
    var V4UUID = class _V4UUID extends ValueUUID {
      static _oneOf(array) {
        return array[Math.floor(array.length * Math.random())];
      }
      static _randomHex() {
        return _V4UUID._oneOf(_V4UUID._chars);
      }
      constructor() {
        super([
          _V4UUID._randomHex(),
          _V4UUID._randomHex(),
          _V4UUID._randomHex(),
          _V4UUID._randomHex(),
          _V4UUID._randomHex(),
          _V4UUID._randomHex(),
          _V4UUID._randomHex(),
          _V4UUID._randomHex(),
          "-",
          _V4UUID._randomHex(),
          _V4UUID._randomHex(),
          _V4UUID._randomHex(),
          _V4UUID._randomHex(),
          "-",
          "4",
          _V4UUID._randomHex(),
          _V4UUID._randomHex(),
          _V4UUID._randomHex(),
          "-",
          _V4UUID._oneOf(_V4UUID._timeHighBits),
          _V4UUID._randomHex(),
          _V4UUID._randomHex(),
          _V4UUID._randomHex(),
          "-",
          _V4UUID._randomHex(),
          _V4UUID._randomHex(),
          _V4UUID._randomHex(),
          _V4UUID._randomHex(),
          _V4UUID._randomHex(),
          _V4UUID._randomHex(),
          _V4UUID._randomHex(),
          _V4UUID._randomHex(),
          _V4UUID._randomHex(),
          _V4UUID._randomHex(),
          _V4UUID._randomHex(),
          _V4UUID._randomHex()
        ].join(""));
      }
    };
    V4UUID._chars = ["0", "1", "2", "3", "4", "5", "6", "6", "7", "8", "9", "a", "b", "c", "d", "e", "f"];
    V4UUID._timeHighBits = ["8", "9", "a", "b"];
    exports.empty = new ValueUUID("00000000-0000-0000-0000-000000000000");
    function v4() {
      return new V4UUID();
    }
    exports.v4 = v4;
    var _UUIDPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    function isUUID(value) {
      return _UUIDPattern.test(value);
    }
    exports.isUUID = isUUID;
    function parse(value) {
      if (!isUUID(value)) {
        throw new Error("invalid uuid");
      }
      return new ValueUUID(value);
    }
    exports.parse = parse;
    function generateUuid() {
      return v4().asHex();
    }
    exports.generateUuid = generateUuid;
  }
});

// node_modules/vscode-languageserver/lib/common/progress.js
var require_progress = __commonJS({
  "node_modules/vscode-languageserver/lib/common/progress.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.attachPartialResult = exports.ProgressFeature = exports.attachWorkDone = void 0;
    var vscode_languageserver_protocol_1 = require_main3();
    var uuid_1 = require_uuid();
    var WorkDoneProgressReporterImpl = class _WorkDoneProgressReporterImpl {
      constructor(_connection, _token) {
        this._connection = _connection;
        this._token = _token;
        _WorkDoneProgressReporterImpl.Instances.set(this._token, this);
      }
      begin(title, percentage, message, cancellable) {
        let param = {
          kind: "begin",
          title,
          percentage,
          message,
          cancellable
        };
        this._connection.sendProgress(vscode_languageserver_protocol_1.WorkDoneProgress.type, this._token, param);
      }
      report(arg0, arg1) {
        let param = {
          kind: "report"
        };
        if (typeof arg0 === "number") {
          param.percentage = arg0;
          if (arg1 !== void 0) {
            param.message = arg1;
          }
        } else {
          param.message = arg0;
        }
        this._connection.sendProgress(vscode_languageserver_protocol_1.WorkDoneProgress.type, this._token, param);
      }
      done() {
        _WorkDoneProgressReporterImpl.Instances.delete(this._token);
        this._connection.sendProgress(vscode_languageserver_protocol_1.WorkDoneProgress.type, this._token, { kind: "end" });
      }
    };
    WorkDoneProgressReporterImpl.Instances = /* @__PURE__ */ new Map();
    var WorkDoneProgressServerReporterImpl = class extends WorkDoneProgressReporterImpl {
      constructor(connection2, token) {
        super(connection2, token);
        this._source = new vscode_languageserver_protocol_1.CancellationTokenSource();
      }
      get token() {
        return this._source.token;
      }
      done() {
        this._source.dispose();
        super.done();
      }
      cancel() {
        this._source.cancel();
      }
    };
    var NullProgressReporter = class {
      constructor() {
      }
      begin() {
      }
      report() {
      }
      done() {
      }
    };
    var NullProgressServerReporter = class extends NullProgressReporter {
      constructor() {
        super();
        this._source = new vscode_languageserver_protocol_1.CancellationTokenSource();
      }
      get token() {
        return this._source.token;
      }
      done() {
        this._source.dispose();
      }
      cancel() {
        this._source.cancel();
      }
    };
    function attachWorkDone(connection2, params) {
      if (params === void 0 || params.workDoneToken === void 0) {
        return new NullProgressReporter();
      }
      const token = params.workDoneToken;
      delete params.workDoneToken;
      return new WorkDoneProgressReporterImpl(connection2, token);
    }
    exports.attachWorkDone = attachWorkDone;
    var ProgressFeature = (Base) => {
      return class extends Base {
        constructor() {
          super();
          this._progressSupported = false;
        }
        initialize(capabilities) {
          super.initialize(capabilities);
          if (capabilities?.window?.workDoneProgress === true) {
            this._progressSupported = true;
            this.connection.onNotification(vscode_languageserver_protocol_1.WorkDoneProgressCancelNotification.type, (params) => {
              let progress = WorkDoneProgressReporterImpl.Instances.get(params.token);
              if (progress instanceof WorkDoneProgressServerReporterImpl || progress instanceof NullProgressServerReporter) {
                progress.cancel();
              }
            });
          }
        }
        attachWorkDoneProgress(token) {
          if (token === void 0) {
            return new NullProgressReporter();
          } else {
            return new WorkDoneProgressReporterImpl(this.connection, token);
          }
        }
        createWorkDoneProgress() {
          if (this._progressSupported) {
            const token = (0, uuid_1.generateUuid)();
            return this.connection.sendRequest(vscode_languageserver_protocol_1.WorkDoneProgressCreateRequest.type, { token }).then(() => {
              const result = new WorkDoneProgressServerReporterImpl(this.connection, token);
              return result;
            });
          } else {
            return Promise.resolve(new NullProgressServerReporter());
          }
        }
      };
    };
    exports.ProgressFeature = ProgressFeature;
    var ResultProgress;
    (function(ResultProgress2) {
      ResultProgress2.type = new vscode_languageserver_protocol_1.ProgressType();
    })(ResultProgress || (ResultProgress = {}));
    var ResultProgressReporterImpl = class {
      constructor(_connection, _token) {
        this._connection = _connection;
        this._token = _token;
      }
      report(data) {
        this._connection.sendProgress(ResultProgress.type, this._token, data);
      }
    };
    function attachPartialResult(connection2, params) {
      if (params === void 0 || params.partialResultToken === void 0) {
        return void 0;
      }
      const token = params.partialResultToken;
      delete params.partialResultToken;
      return new ResultProgressReporterImpl(connection2, token);
    }
    exports.attachPartialResult = attachPartialResult;
  }
});

// node_modules/vscode-languageserver/lib/common/configuration.js
var require_configuration = __commonJS({
  "node_modules/vscode-languageserver/lib/common/configuration.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ConfigurationFeature = void 0;
    var vscode_languageserver_protocol_1 = require_main3();
    var Is = require_is();
    var ConfigurationFeature = (Base) => {
      return class extends Base {
        getConfiguration(arg) {
          if (!arg) {
            return this._getConfiguration({});
          } else if (Is.string(arg)) {
            return this._getConfiguration({ section: arg });
          } else {
            return this._getConfiguration(arg);
          }
        }
        _getConfiguration(arg) {
          let params = {
            items: Array.isArray(arg) ? arg : [arg]
          };
          return this.connection.sendRequest(vscode_languageserver_protocol_1.ConfigurationRequest.type, params).then((result) => {
            if (Array.isArray(result)) {
              return Array.isArray(arg) ? result : result[0];
            } else {
              return Array.isArray(arg) ? [] : null;
            }
          });
        }
      };
    };
    exports.ConfigurationFeature = ConfigurationFeature;
  }
});

// node_modules/vscode-languageserver/lib/common/workspaceFolder.js
var require_workspaceFolder = __commonJS({
  "node_modules/vscode-languageserver/lib/common/workspaceFolder.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.WorkspaceFoldersFeature = void 0;
    var vscode_languageserver_protocol_1 = require_main3();
    var WorkspaceFoldersFeature = (Base) => {
      return class extends Base {
        constructor() {
          super();
          this._notificationIsAutoRegistered = false;
        }
        initialize(capabilities) {
          super.initialize(capabilities);
          let workspaceCapabilities = capabilities.workspace;
          if (workspaceCapabilities && workspaceCapabilities.workspaceFolders) {
            this._onDidChangeWorkspaceFolders = new vscode_languageserver_protocol_1.Emitter();
            this.connection.onNotification(vscode_languageserver_protocol_1.DidChangeWorkspaceFoldersNotification.type, (params) => {
              this._onDidChangeWorkspaceFolders.fire(params.event);
            });
          }
        }
        fillServerCapabilities(capabilities) {
          super.fillServerCapabilities(capabilities);
          const changeNotifications = capabilities.workspace?.workspaceFolders?.changeNotifications;
          this._notificationIsAutoRegistered = changeNotifications === true || typeof changeNotifications === "string";
        }
        getWorkspaceFolders() {
          return this.connection.sendRequest(vscode_languageserver_protocol_1.WorkspaceFoldersRequest.type);
        }
        get onDidChangeWorkspaceFolders() {
          if (!this._onDidChangeWorkspaceFolders) {
            throw new Error("Client doesn't support sending workspace folder change events.");
          }
          if (!this._notificationIsAutoRegistered && !this._unregistration) {
            this._unregistration = this.connection.client.register(vscode_languageserver_protocol_1.DidChangeWorkspaceFoldersNotification.type);
          }
          return this._onDidChangeWorkspaceFolders.event;
        }
      };
    };
    exports.WorkspaceFoldersFeature = WorkspaceFoldersFeature;
  }
});

// node_modules/vscode-languageserver/lib/common/callHierarchy.js
var require_callHierarchy = __commonJS({
  "node_modules/vscode-languageserver/lib/common/callHierarchy.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.CallHierarchyFeature = void 0;
    var vscode_languageserver_protocol_1 = require_main3();
    var CallHierarchyFeature = (Base) => {
      return class extends Base {
        get callHierarchy() {
          return {
            onPrepare: (handler) => {
              return this.connection.onRequest(vscode_languageserver_protocol_1.CallHierarchyPrepareRequest.type, (params, cancel) => {
                return handler(params, cancel, this.attachWorkDoneProgress(params), void 0);
              });
            },
            onIncomingCalls: (handler) => {
              const type = vscode_languageserver_protocol_1.CallHierarchyIncomingCallsRequest.type;
              return this.connection.onRequest(type, (params, cancel) => {
                return handler(params, cancel, this.attachWorkDoneProgress(params), this.attachPartialResultProgress(type, params));
              });
            },
            onOutgoingCalls: (handler) => {
              const type = vscode_languageserver_protocol_1.CallHierarchyOutgoingCallsRequest.type;
              return this.connection.onRequest(type, (params, cancel) => {
                return handler(params, cancel, this.attachWorkDoneProgress(params), this.attachPartialResultProgress(type, params));
              });
            }
          };
        }
      };
    };
    exports.CallHierarchyFeature = CallHierarchyFeature;
  }
});

// node_modules/vscode-languageserver/lib/common/semanticTokens.js
var require_semanticTokens = __commonJS({
  "node_modules/vscode-languageserver/lib/common/semanticTokens.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.SemanticTokensBuilder = exports.SemanticTokensDiff = exports.SemanticTokensFeature = void 0;
    var vscode_languageserver_protocol_1 = require_main3();
    var SemanticTokensFeature = (Base) => {
      return class extends Base {
        get semanticTokens() {
          return {
            refresh: () => {
              return this.connection.sendRequest(vscode_languageserver_protocol_1.SemanticTokensRefreshRequest.type);
            },
            on: (handler) => {
              const type = vscode_languageserver_protocol_1.SemanticTokensRequest.type;
              return this.connection.onRequest(type, (params, cancel) => {
                return handler(params, cancel, this.attachWorkDoneProgress(params), this.attachPartialResultProgress(type, params));
              });
            },
            onDelta: (handler) => {
              const type = vscode_languageserver_protocol_1.SemanticTokensDeltaRequest.type;
              return this.connection.onRequest(type, (params, cancel) => {
                return handler(params, cancel, this.attachWorkDoneProgress(params), this.attachPartialResultProgress(type, params));
              });
            },
            onRange: (handler) => {
              const type = vscode_languageserver_protocol_1.SemanticTokensRangeRequest.type;
              return this.connection.onRequest(type, (params, cancel) => {
                return handler(params, cancel, this.attachWorkDoneProgress(params), this.attachPartialResultProgress(type, params));
              });
            }
          };
        }
      };
    };
    exports.SemanticTokensFeature = SemanticTokensFeature;
    var SemanticTokensDiff = class {
      constructor(originalSequence, modifiedSequence) {
        this.originalSequence = originalSequence;
        this.modifiedSequence = modifiedSequence;
      }
      computeDiff() {
        const originalLength = this.originalSequence.length;
        const modifiedLength = this.modifiedSequence.length;
        let startIndex = 0;
        while (startIndex < modifiedLength && startIndex < originalLength && this.originalSequence[startIndex] === this.modifiedSequence[startIndex]) {
          startIndex++;
        }
        if (startIndex < modifiedLength && startIndex < originalLength) {
          let originalEndIndex = originalLength - 1;
          let modifiedEndIndex = modifiedLength - 1;
          while (originalEndIndex >= startIndex && modifiedEndIndex >= startIndex && this.originalSequence[originalEndIndex] === this.modifiedSequence[modifiedEndIndex]) {
            originalEndIndex--;
            modifiedEndIndex--;
          }
          if (originalEndIndex < startIndex || modifiedEndIndex < startIndex) {
            originalEndIndex++;
            modifiedEndIndex++;
          }
          const deleteCount = originalEndIndex - startIndex + 1;
          const newData = this.modifiedSequence.slice(startIndex, modifiedEndIndex + 1);
          if (newData.length === 1 && newData[0] === this.originalSequence[originalEndIndex]) {
            return [
              { start: startIndex, deleteCount: deleteCount - 1 }
            ];
          } else {
            return [
              { start: startIndex, deleteCount, data: newData }
            ];
          }
        } else if (startIndex < modifiedLength) {
          return [
            { start: startIndex, deleteCount: 0, data: this.modifiedSequence.slice(startIndex) }
          ];
        } else if (startIndex < originalLength) {
          return [
            { start: startIndex, deleteCount: originalLength - startIndex }
          ];
        } else {
          return [];
        }
      }
    };
    exports.SemanticTokensDiff = SemanticTokensDiff;
    var SemanticTokensBuilder2 = class {
      constructor() {
        this._prevData = void 0;
        this.initialize();
      }
      initialize() {
        this._id = Date.now();
        this._prevLine = 0;
        this._prevChar = 0;
        this._data = [];
        this._dataLen = 0;
      }
      push(line, char, length, tokenType, tokenModifiers) {
        let pushLine = line;
        let pushChar = char;
        if (this._dataLen > 0) {
          pushLine -= this._prevLine;
          if (pushLine === 0) {
            pushChar -= this._prevChar;
          }
        }
        this._data[this._dataLen++] = pushLine;
        this._data[this._dataLen++] = pushChar;
        this._data[this._dataLen++] = length;
        this._data[this._dataLen++] = tokenType;
        this._data[this._dataLen++] = tokenModifiers;
        this._prevLine = line;
        this._prevChar = char;
      }
      get id() {
        return this._id.toString();
      }
      previousResult(id) {
        if (this.id === id) {
          this._prevData = this._data;
        }
        this.initialize();
      }
      build() {
        this._prevData = void 0;
        return {
          resultId: this.id,
          data: this._data
        };
      }
      canBuildEdits() {
        return this._prevData !== void 0;
      }
      buildEdits() {
        if (this._prevData !== void 0) {
          return {
            resultId: this.id,
            edits: new SemanticTokensDiff(this._prevData, this._data).computeDiff()
          };
        } else {
          return this.build();
        }
      }
    };
    exports.SemanticTokensBuilder = SemanticTokensBuilder2;
  }
});

// node_modules/vscode-languageserver/lib/common/showDocument.js
var require_showDocument = __commonJS({
  "node_modules/vscode-languageserver/lib/common/showDocument.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ShowDocumentFeature = void 0;
    var vscode_languageserver_protocol_1 = require_main3();
    var ShowDocumentFeature = (Base) => {
      return class extends Base {
        showDocument(params) {
          return this.connection.sendRequest(vscode_languageserver_protocol_1.ShowDocumentRequest.type, params);
        }
      };
    };
    exports.ShowDocumentFeature = ShowDocumentFeature;
  }
});

// node_modules/vscode-languageserver/lib/common/fileOperations.js
var require_fileOperations = __commonJS({
  "node_modules/vscode-languageserver/lib/common/fileOperations.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.FileOperationsFeature = void 0;
    var vscode_languageserver_protocol_1 = require_main3();
    var FileOperationsFeature = (Base) => {
      return class extends Base {
        onDidCreateFiles(handler) {
          return this.connection.onNotification(vscode_languageserver_protocol_1.DidCreateFilesNotification.type, (params) => {
            handler(params);
          });
        }
        onDidRenameFiles(handler) {
          return this.connection.onNotification(vscode_languageserver_protocol_1.DidRenameFilesNotification.type, (params) => {
            handler(params);
          });
        }
        onDidDeleteFiles(handler) {
          return this.connection.onNotification(vscode_languageserver_protocol_1.DidDeleteFilesNotification.type, (params) => {
            handler(params);
          });
        }
        onWillCreateFiles(handler) {
          return this.connection.onRequest(vscode_languageserver_protocol_1.WillCreateFilesRequest.type, (params, cancel) => {
            return handler(params, cancel);
          });
        }
        onWillRenameFiles(handler) {
          return this.connection.onRequest(vscode_languageserver_protocol_1.WillRenameFilesRequest.type, (params, cancel) => {
            return handler(params, cancel);
          });
        }
        onWillDeleteFiles(handler) {
          return this.connection.onRequest(vscode_languageserver_protocol_1.WillDeleteFilesRequest.type, (params, cancel) => {
            return handler(params, cancel);
          });
        }
      };
    };
    exports.FileOperationsFeature = FileOperationsFeature;
  }
});

// node_modules/vscode-languageserver/lib/common/linkedEditingRange.js
var require_linkedEditingRange = __commonJS({
  "node_modules/vscode-languageserver/lib/common/linkedEditingRange.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.LinkedEditingRangeFeature = void 0;
    var vscode_languageserver_protocol_1 = require_main3();
    var LinkedEditingRangeFeature = (Base) => {
      return class extends Base {
        onLinkedEditingRange(handler) {
          return this.connection.onRequest(vscode_languageserver_protocol_1.LinkedEditingRangeRequest.type, (params, cancel) => {
            return handler(params, cancel, this.attachWorkDoneProgress(params), void 0);
          });
        }
      };
    };
    exports.LinkedEditingRangeFeature = LinkedEditingRangeFeature;
  }
});

// node_modules/vscode-languageserver/lib/common/typeHierarchy.js
var require_typeHierarchy = __commonJS({
  "node_modules/vscode-languageserver/lib/common/typeHierarchy.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.TypeHierarchyFeature = void 0;
    var vscode_languageserver_protocol_1 = require_main3();
    var TypeHierarchyFeature = (Base) => {
      return class extends Base {
        get typeHierarchy() {
          return {
            onPrepare: (handler) => {
              return this.connection.onRequest(vscode_languageserver_protocol_1.TypeHierarchyPrepareRequest.type, (params, cancel) => {
                return handler(params, cancel, this.attachWorkDoneProgress(params), void 0);
              });
            },
            onSupertypes: (handler) => {
              const type = vscode_languageserver_protocol_1.TypeHierarchySupertypesRequest.type;
              return this.connection.onRequest(type, (params, cancel) => {
                return handler(params, cancel, this.attachWorkDoneProgress(params), this.attachPartialResultProgress(type, params));
              });
            },
            onSubtypes: (handler) => {
              const type = vscode_languageserver_protocol_1.TypeHierarchySubtypesRequest.type;
              return this.connection.onRequest(type, (params, cancel) => {
                return handler(params, cancel, this.attachWorkDoneProgress(params), this.attachPartialResultProgress(type, params));
              });
            }
          };
        }
      };
    };
    exports.TypeHierarchyFeature = TypeHierarchyFeature;
  }
});

// node_modules/vscode-languageserver/lib/common/inlineValue.js
var require_inlineValue = __commonJS({
  "node_modules/vscode-languageserver/lib/common/inlineValue.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.InlineValueFeature = void 0;
    var vscode_languageserver_protocol_1 = require_main3();
    var InlineValueFeature = (Base) => {
      return class extends Base {
        get inlineValue() {
          return {
            refresh: () => {
              return this.connection.sendRequest(vscode_languageserver_protocol_1.InlineValueRefreshRequest.type);
            },
            on: (handler) => {
              return this.connection.onRequest(vscode_languageserver_protocol_1.InlineValueRequest.type, (params, cancel) => {
                return handler(params, cancel, this.attachWorkDoneProgress(params));
              });
            }
          };
        }
      };
    };
    exports.InlineValueFeature = InlineValueFeature;
  }
});

// node_modules/vscode-languageserver/lib/common/foldingRange.js
var require_foldingRange = __commonJS({
  "node_modules/vscode-languageserver/lib/common/foldingRange.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.FoldingRangeFeature = void 0;
    var vscode_languageserver_protocol_1 = require_main3();
    var FoldingRangeFeature = (Base) => {
      return class extends Base {
        get foldingRange() {
          return {
            refresh: () => {
              return this.connection.sendRequest(vscode_languageserver_protocol_1.FoldingRangeRefreshRequest.type);
            },
            on: (handler) => {
              const type = vscode_languageserver_protocol_1.FoldingRangeRequest.type;
              return this.connection.onRequest(type, (params, cancel) => {
                return handler(params, cancel, this.attachWorkDoneProgress(params), this.attachPartialResultProgress(type, params));
              });
            }
          };
        }
      };
    };
    exports.FoldingRangeFeature = FoldingRangeFeature;
  }
});

// node_modules/vscode-languageserver/lib/common/inlayHint.js
var require_inlayHint = __commonJS({
  "node_modules/vscode-languageserver/lib/common/inlayHint.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.InlayHintFeature = void 0;
    var vscode_languageserver_protocol_1 = require_main3();
    var InlayHintFeature = (Base) => {
      return class extends Base {
        get inlayHint() {
          return {
            refresh: () => {
              return this.connection.sendRequest(vscode_languageserver_protocol_1.InlayHintRefreshRequest.type);
            },
            on: (handler) => {
              return this.connection.onRequest(vscode_languageserver_protocol_1.InlayHintRequest.type, (params, cancel) => {
                return handler(params, cancel, this.attachWorkDoneProgress(params));
              });
            },
            resolve: (handler) => {
              return this.connection.onRequest(vscode_languageserver_protocol_1.InlayHintResolveRequest.type, (params, cancel) => {
                return handler(params, cancel);
              });
            }
          };
        }
      };
    };
    exports.InlayHintFeature = InlayHintFeature;
  }
});

// node_modules/vscode-languageserver/lib/common/diagnostic.js
var require_diagnostic = __commonJS({
  "node_modules/vscode-languageserver/lib/common/diagnostic.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.DiagnosticFeature = void 0;
    var vscode_languageserver_protocol_1 = require_main3();
    var DiagnosticFeature = (Base) => {
      return class extends Base {
        get diagnostics() {
          return {
            refresh: () => {
              return this.connection.sendRequest(vscode_languageserver_protocol_1.DiagnosticRefreshRequest.type);
            },
            on: (handler) => {
              return this.connection.onRequest(vscode_languageserver_protocol_1.DocumentDiagnosticRequest.type, (params, cancel) => {
                return handler(params, cancel, this.attachWorkDoneProgress(params), this.attachPartialResultProgress(vscode_languageserver_protocol_1.DocumentDiagnosticRequest.partialResult, params));
              });
            },
            onWorkspace: (handler) => {
              return this.connection.onRequest(vscode_languageserver_protocol_1.WorkspaceDiagnosticRequest.type, (params, cancel) => {
                return handler(params, cancel, this.attachWorkDoneProgress(params), this.attachPartialResultProgress(vscode_languageserver_protocol_1.WorkspaceDiagnosticRequest.partialResult, params));
              });
            }
          };
        }
      };
    };
    exports.DiagnosticFeature = DiagnosticFeature;
  }
});

// node_modules/vscode-languageserver/lib/common/textDocuments.js
var require_textDocuments = __commonJS({
  "node_modules/vscode-languageserver/lib/common/textDocuments.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.TextDocuments = void 0;
    var vscode_languageserver_protocol_1 = require_main3();
    var TextDocuments2 = class {
      /**
       * Create a new text document manager.
       */
      constructor(configuration) {
        this._configuration = configuration;
        this._syncedDocuments = /* @__PURE__ */ new Map();
        this._onDidChangeContent = new vscode_languageserver_protocol_1.Emitter();
        this._onDidOpen = new vscode_languageserver_protocol_1.Emitter();
        this._onDidClose = new vscode_languageserver_protocol_1.Emitter();
        this._onDidSave = new vscode_languageserver_protocol_1.Emitter();
        this._onWillSave = new vscode_languageserver_protocol_1.Emitter();
      }
      /**
       * An event that fires when a text document managed by this manager
       * has been opened.
       */
      get onDidOpen() {
        return this._onDidOpen.event;
      }
      /**
       * An event that fires when a text document managed by this manager
       * has been opened or the content changes.
       */
      get onDidChangeContent() {
        return this._onDidChangeContent.event;
      }
      /**
       * An event that fires when a text document managed by this manager
       * will be saved.
       */
      get onWillSave() {
        return this._onWillSave.event;
      }
      /**
       * Sets a handler that will be called if a participant wants to provide
       * edits during a text document save.
       */
      onWillSaveWaitUntil(handler) {
        this._willSaveWaitUntil = handler;
      }
      /**
       * An event that fires when a text document managed by this manager
       * has been saved.
       */
      get onDidSave() {
        return this._onDidSave.event;
      }
      /**
       * An event that fires when a text document managed by this manager
       * has been closed.
       */
      get onDidClose() {
        return this._onDidClose.event;
      }
      /**
       * Returns the document for the given URI. Returns undefined if
       * the document is not managed by this instance.
       *
       * @param uri The text document's URI to retrieve.
       * @return the text document or `undefined`.
       */
      get(uri) {
        return this._syncedDocuments.get(uri);
      }
      /**
       * Returns all text documents managed by this instance.
       *
       * @return all text documents.
       */
      all() {
        return Array.from(this._syncedDocuments.values());
      }
      /**
       * Returns the URIs of all text documents managed by this instance.
       *
       * @return the URI's of all text documents.
       */
      keys() {
        return Array.from(this._syncedDocuments.keys());
      }
      /**
       * Listens for `low level` notification on the given connection to
       * update the text documents managed by this instance.
       *
       * Please note that the connection only provides handlers not an event model. Therefore
       * listening on a connection will overwrite the following handlers on a connection:
       * `onDidOpenTextDocument`, `onDidChangeTextDocument`, `onDidCloseTextDocument`,
       * `onWillSaveTextDocument`, `onWillSaveTextDocumentWaitUntil` and `onDidSaveTextDocument`.
       *
       * Use the corresponding events on the TextDocuments instance instead.
       *
       * @param connection The connection to listen on.
       */
      listen(connection2) {
        connection2.__textDocumentSync = vscode_languageserver_protocol_1.TextDocumentSyncKind.Incremental;
        const disposables = [];
        disposables.push(connection2.onDidOpenTextDocument((event) => {
          const td = event.textDocument;
          const document = this._configuration.create(td.uri, td.languageId, td.version, td.text);
          this._syncedDocuments.set(td.uri, document);
          const toFire = Object.freeze({ document });
          this._onDidOpen.fire(toFire);
          this._onDidChangeContent.fire(toFire);
        }));
        disposables.push(connection2.onDidChangeTextDocument((event) => {
          const td = event.textDocument;
          const changes = event.contentChanges;
          if (changes.length === 0) {
            return;
          }
          const { version } = td;
          if (version === null || version === void 0) {
            throw new Error(`Received document change event for ${td.uri} without valid version identifier`);
          }
          let syncedDocument = this._syncedDocuments.get(td.uri);
          if (syncedDocument !== void 0) {
            syncedDocument = this._configuration.update(syncedDocument, changes, version);
            this._syncedDocuments.set(td.uri, syncedDocument);
            this._onDidChangeContent.fire(Object.freeze({ document: syncedDocument }));
          }
        }));
        disposables.push(connection2.onDidCloseTextDocument((event) => {
          let syncedDocument = this._syncedDocuments.get(event.textDocument.uri);
          if (syncedDocument !== void 0) {
            this._syncedDocuments.delete(event.textDocument.uri);
            this._onDidClose.fire(Object.freeze({ document: syncedDocument }));
          }
        }));
        disposables.push(connection2.onWillSaveTextDocument((event) => {
          let syncedDocument = this._syncedDocuments.get(event.textDocument.uri);
          if (syncedDocument !== void 0) {
            this._onWillSave.fire(Object.freeze({ document: syncedDocument, reason: event.reason }));
          }
        }));
        disposables.push(connection2.onWillSaveTextDocumentWaitUntil((event, token) => {
          let syncedDocument = this._syncedDocuments.get(event.textDocument.uri);
          if (syncedDocument !== void 0 && this._willSaveWaitUntil) {
            return this._willSaveWaitUntil(Object.freeze({ document: syncedDocument, reason: event.reason }), token);
          } else {
            return [];
          }
        }));
        disposables.push(connection2.onDidSaveTextDocument((event) => {
          let syncedDocument = this._syncedDocuments.get(event.textDocument.uri);
          if (syncedDocument !== void 0) {
            this._onDidSave.fire(Object.freeze({ document: syncedDocument }));
          }
        }));
        return vscode_languageserver_protocol_1.Disposable.create(() => {
          disposables.forEach((disposable) => disposable.dispose());
        });
      }
    };
    exports.TextDocuments = TextDocuments2;
  }
});

// node_modules/vscode-languageserver/lib/common/notebook.js
var require_notebook = __commonJS({
  "node_modules/vscode-languageserver/lib/common/notebook.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.NotebookDocuments = exports.NotebookSyncFeature = void 0;
    var vscode_languageserver_protocol_1 = require_main3();
    var textDocuments_1 = require_textDocuments();
    var NotebookSyncFeature = (Base) => {
      return class extends Base {
        get synchronization() {
          return {
            onDidOpenNotebookDocument: (handler) => {
              return this.connection.onNotification(vscode_languageserver_protocol_1.DidOpenNotebookDocumentNotification.type, (params) => {
                handler(params);
              });
            },
            onDidChangeNotebookDocument: (handler) => {
              return this.connection.onNotification(vscode_languageserver_protocol_1.DidChangeNotebookDocumentNotification.type, (params) => {
                handler(params);
              });
            },
            onDidSaveNotebookDocument: (handler) => {
              return this.connection.onNotification(vscode_languageserver_protocol_1.DidSaveNotebookDocumentNotification.type, (params) => {
                handler(params);
              });
            },
            onDidCloseNotebookDocument: (handler) => {
              return this.connection.onNotification(vscode_languageserver_protocol_1.DidCloseNotebookDocumentNotification.type, (params) => {
                handler(params);
              });
            }
          };
        }
      };
    };
    exports.NotebookSyncFeature = NotebookSyncFeature;
    var CellTextDocumentConnection = class _CellTextDocumentConnection {
      onDidOpenTextDocument(handler) {
        this.openHandler = handler;
        return vscode_languageserver_protocol_1.Disposable.create(() => {
          this.openHandler = void 0;
        });
      }
      openTextDocument(params) {
        this.openHandler && this.openHandler(params);
      }
      onDidChangeTextDocument(handler) {
        this.changeHandler = handler;
        return vscode_languageserver_protocol_1.Disposable.create(() => {
          this.changeHandler = handler;
        });
      }
      changeTextDocument(params) {
        this.changeHandler && this.changeHandler(params);
      }
      onDidCloseTextDocument(handler) {
        this.closeHandler = handler;
        return vscode_languageserver_protocol_1.Disposable.create(() => {
          this.closeHandler = void 0;
        });
      }
      closeTextDocument(params) {
        this.closeHandler && this.closeHandler(params);
      }
      onWillSaveTextDocument() {
        return _CellTextDocumentConnection.NULL_DISPOSE;
      }
      onWillSaveTextDocumentWaitUntil() {
        return _CellTextDocumentConnection.NULL_DISPOSE;
      }
      onDidSaveTextDocument() {
        return _CellTextDocumentConnection.NULL_DISPOSE;
      }
    };
    CellTextDocumentConnection.NULL_DISPOSE = Object.freeze({ dispose: () => {
    } });
    var NotebookDocuments = class {
      constructor(configurationOrTextDocuments) {
        if (configurationOrTextDocuments instanceof textDocuments_1.TextDocuments) {
          this._cellTextDocuments = configurationOrTextDocuments;
        } else {
          this._cellTextDocuments = new textDocuments_1.TextDocuments(configurationOrTextDocuments);
        }
        this.notebookDocuments = /* @__PURE__ */ new Map();
        this.notebookCellMap = /* @__PURE__ */ new Map();
        this._onDidOpen = new vscode_languageserver_protocol_1.Emitter();
        this._onDidChange = new vscode_languageserver_protocol_1.Emitter();
        this._onDidSave = new vscode_languageserver_protocol_1.Emitter();
        this._onDidClose = new vscode_languageserver_protocol_1.Emitter();
      }
      get cellTextDocuments() {
        return this._cellTextDocuments;
      }
      getCellTextDocument(cell) {
        return this._cellTextDocuments.get(cell.document);
      }
      getNotebookDocument(uri) {
        return this.notebookDocuments.get(uri);
      }
      getNotebookCell(uri) {
        const value = this.notebookCellMap.get(uri);
        return value && value[0];
      }
      findNotebookDocumentForCell(cell) {
        const key = typeof cell === "string" ? cell : cell.document;
        const value = this.notebookCellMap.get(key);
        return value && value[1];
      }
      get onDidOpen() {
        return this._onDidOpen.event;
      }
      get onDidSave() {
        return this._onDidSave.event;
      }
      get onDidChange() {
        return this._onDidChange.event;
      }
      get onDidClose() {
        return this._onDidClose.event;
      }
      /**
       * Listens for `low level` notification on the given connection to
       * update the notebook documents managed by this instance.
       *
       * Please note that the connection only provides handlers not an event model. Therefore
       * listening on a connection will overwrite the following handlers on a connection:
       * `onDidOpenNotebookDocument`, `onDidChangeNotebookDocument`, `onDidSaveNotebookDocument`,
       *  and `onDidCloseNotebookDocument`.
       *
       * @param connection The connection to listen on.
       */
      listen(connection2) {
        const cellTextDocumentConnection = new CellTextDocumentConnection();
        const disposables = [];
        disposables.push(this.cellTextDocuments.listen(cellTextDocumentConnection));
        disposables.push(connection2.notebooks.synchronization.onDidOpenNotebookDocument((params) => {
          this.notebookDocuments.set(params.notebookDocument.uri, params.notebookDocument);
          for (const cellTextDocument of params.cellTextDocuments) {
            cellTextDocumentConnection.openTextDocument({ textDocument: cellTextDocument });
          }
          this.updateCellMap(params.notebookDocument);
          this._onDidOpen.fire(params.notebookDocument);
        }));
        disposables.push(connection2.notebooks.synchronization.onDidChangeNotebookDocument((params) => {
          const notebookDocument = this.notebookDocuments.get(params.notebookDocument.uri);
          if (notebookDocument === void 0) {
            return;
          }
          notebookDocument.version = params.notebookDocument.version;
          const oldMetadata = notebookDocument.metadata;
          let metadataChanged = false;
          const change = params.change;
          if (change.metadata !== void 0) {
            metadataChanged = true;
            notebookDocument.metadata = change.metadata;
          }
          const opened = [];
          const closed = [];
          const data = [];
          const text = [];
          if (change.cells !== void 0) {
            const changedCells = change.cells;
            if (changedCells.structure !== void 0) {
              const array = changedCells.structure.array;
              notebookDocument.cells.splice(array.start, array.deleteCount, ...array.cells !== void 0 ? array.cells : []);
              if (changedCells.structure.didOpen !== void 0) {
                for (const open of changedCells.structure.didOpen) {
                  cellTextDocumentConnection.openTextDocument({ textDocument: open });
                  opened.push(open.uri);
                }
              }
              if (changedCells.structure.didClose) {
                for (const close of changedCells.structure.didClose) {
                  cellTextDocumentConnection.closeTextDocument({ textDocument: close });
                  closed.push(close.uri);
                }
              }
            }
            if (changedCells.data !== void 0) {
              const cellUpdates = new Map(changedCells.data.map((cell) => [cell.document, cell]));
              for (let i = 0; i <= notebookDocument.cells.length; i++) {
                const change2 = cellUpdates.get(notebookDocument.cells[i].document);
                if (change2 !== void 0) {
                  const old = notebookDocument.cells.splice(i, 1, change2);
                  data.push({ old: old[0], new: change2 });
                  cellUpdates.delete(change2.document);
                  if (cellUpdates.size === 0) {
                    break;
                  }
                }
              }
            }
            if (changedCells.textContent !== void 0) {
              for (const cellTextDocument of changedCells.textContent) {
                cellTextDocumentConnection.changeTextDocument({ textDocument: cellTextDocument.document, contentChanges: cellTextDocument.changes });
                text.push(cellTextDocument.document.uri);
              }
            }
          }
          this.updateCellMap(notebookDocument);
          const changeEvent = { notebookDocument };
          if (metadataChanged) {
            changeEvent.metadata = { old: oldMetadata, new: notebookDocument.metadata };
          }
          const added = [];
          for (const open of opened) {
            added.push(this.getNotebookCell(open));
          }
          const removed = [];
          for (const close of closed) {
            removed.push(this.getNotebookCell(close));
          }
          const textContent = [];
          for (const change2 of text) {
            textContent.push(this.getNotebookCell(change2));
          }
          if (added.length > 0 || removed.length > 0 || data.length > 0 || textContent.length > 0) {
            changeEvent.cells = { added, removed, changed: { data, textContent } };
          }
          if (changeEvent.metadata !== void 0 || changeEvent.cells !== void 0) {
            this._onDidChange.fire(changeEvent);
          }
        }));
        disposables.push(connection2.notebooks.synchronization.onDidSaveNotebookDocument((params) => {
          const notebookDocument = this.notebookDocuments.get(params.notebookDocument.uri);
          if (notebookDocument === void 0) {
            return;
          }
          this._onDidSave.fire(notebookDocument);
        }));
        disposables.push(connection2.notebooks.synchronization.onDidCloseNotebookDocument((params) => {
          const notebookDocument = this.notebookDocuments.get(params.notebookDocument.uri);
          if (notebookDocument === void 0) {
            return;
          }
          this._onDidClose.fire(notebookDocument);
          for (const cellTextDocument of params.cellTextDocuments) {
            cellTextDocumentConnection.closeTextDocument({ textDocument: cellTextDocument });
          }
          this.notebookDocuments.delete(params.notebookDocument.uri);
          for (const cell of notebookDocument.cells) {
            this.notebookCellMap.delete(cell.document);
          }
        }));
        return vscode_languageserver_protocol_1.Disposable.create(() => {
          disposables.forEach((disposable) => disposable.dispose());
        });
      }
      updateCellMap(notebookDocument) {
        for (const cell of notebookDocument.cells) {
          this.notebookCellMap.set(cell.document, [cell, notebookDocument]);
        }
      }
    };
    exports.NotebookDocuments = NotebookDocuments;
  }
});

// node_modules/vscode-languageserver/lib/common/moniker.js
var require_moniker = __commonJS({
  "node_modules/vscode-languageserver/lib/common/moniker.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.MonikerFeature = void 0;
    var vscode_languageserver_protocol_1 = require_main3();
    var MonikerFeature = (Base) => {
      return class extends Base {
        get moniker() {
          return {
            on: (handler) => {
              const type = vscode_languageserver_protocol_1.MonikerRequest.type;
              return this.connection.onRequest(type, (params, cancel) => {
                return handler(params, cancel, this.attachWorkDoneProgress(params), this.attachPartialResultProgress(type, params));
              });
            }
          };
        }
      };
    };
    exports.MonikerFeature = MonikerFeature;
  }
});

// node_modules/vscode-languageserver/lib/common/server.js
var require_server = __commonJS({
  "node_modules/vscode-languageserver/lib/common/server.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.createConnection = exports.combineFeatures = exports.combineNotebooksFeatures = exports.combineLanguagesFeatures = exports.combineWorkspaceFeatures = exports.combineWindowFeatures = exports.combineClientFeatures = exports.combineTracerFeatures = exports.combineTelemetryFeatures = exports.combineConsoleFeatures = exports._NotebooksImpl = exports._LanguagesImpl = exports.BulkUnregistration = exports.BulkRegistration = exports.ErrorMessageTracker = void 0;
    var vscode_languageserver_protocol_1 = require_main3();
    var Is = require_is();
    var UUID = require_uuid();
    var progress_1 = require_progress();
    var configuration_1 = require_configuration();
    var workspaceFolder_1 = require_workspaceFolder();
    var callHierarchy_1 = require_callHierarchy();
    var semanticTokens_1 = require_semanticTokens();
    var showDocument_1 = require_showDocument();
    var fileOperations_1 = require_fileOperations();
    var linkedEditingRange_1 = require_linkedEditingRange();
    var typeHierarchy_1 = require_typeHierarchy();
    var inlineValue_1 = require_inlineValue();
    var foldingRange_1 = require_foldingRange();
    var inlayHint_1 = require_inlayHint();
    var diagnostic_1 = require_diagnostic();
    var notebook_1 = require_notebook();
    var moniker_1 = require_moniker();
    function null2Undefined(value) {
      if (value === null) {
        return void 0;
      }
      return value;
    }
    var ErrorMessageTracker = class {
      constructor() {
        this._messages = /* @__PURE__ */ Object.create(null);
      }
      /**
       * Add a message to the tracker.
       *
       * @param message The message to add.
       */
      add(message) {
        let count = this._messages[message];
        if (!count) {
          count = 0;
        }
        count++;
        this._messages[message] = count;
      }
      /**
       * Send all tracked messages to the connection's window.
       *
       * @param connection The connection established between client and server.
       */
      sendErrors(connection2) {
        Object.keys(this._messages).forEach((message) => {
          connection2.window.showErrorMessage(message);
        });
      }
    };
    exports.ErrorMessageTracker = ErrorMessageTracker;
    var RemoteConsoleImpl = class {
      constructor() {
      }
      rawAttach(connection2) {
        this._rawConnection = connection2;
      }
      attach(connection2) {
        this._connection = connection2;
      }
      get connection() {
        if (!this._connection) {
          throw new Error("Remote is not attached to a connection yet.");
        }
        return this._connection;
      }
      fillServerCapabilities(_capabilities) {
      }
      initialize(_capabilities) {
      }
      error(message) {
        this.send(vscode_languageserver_protocol_1.MessageType.Error, message);
      }
      warn(message) {
        this.send(vscode_languageserver_protocol_1.MessageType.Warning, message);
      }
      info(message) {
        this.send(vscode_languageserver_protocol_1.MessageType.Info, message);
      }
      log(message) {
        this.send(vscode_languageserver_protocol_1.MessageType.Log, message);
      }
      debug(message) {
        this.send(vscode_languageserver_protocol_1.MessageType.Debug, message);
      }
      send(type, message) {
        if (this._rawConnection) {
          this._rawConnection.sendNotification(vscode_languageserver_protocol_1.LogMessageNotification.type, { type, message }).catch(() => {
            (0, vscode_languageserver_protocol_1.RAL)().console.error(`Sending log message failed`);
          });
        }
      }
    };
    var _RemoteWindowImpl = class {
      constructor() {
      }
      attach(connection2) {
        this._connection = connection2;
      }
      get connection() {
        if (!this._connection) {
          throw new Error("Remote is not attached to a connection yet.");
        }
        return this._connection;
      }
      initialize(_capabilities) {
      }
      fillServerCapabilities(_capabilities) {
      }
      showErrorMessage(message, ...actions) {
        let params = { type: vscode_languageserver_protocol_1.MessageType.Error, message, actions };
        return this.connection.sendRequest(vscode_languageserver_protocol_1.ShowMessageRequest.type, params).then(null2Undefined);
      }
      showWarningMessage(message, ...actions) {
        let params = { type: vscode_languageserver_protocol_1.MessageType.Warning, message, actions };
        return this.connection.sendRequest(vscode_languageserver_protocol_1.ShowMessageRequest.type, params).then(null2Undefined);
      }
      showInformationMessage(message, ...actions) {
        let params = { type: vscode_languageserver_protocol_1.MessageType.Info, message, actions };
        return this.connection.sendRequest(vscode_languageserver_protocol_1.ShowMessageRequest.type, params).then(null2Undefined);
      }
    };
    var RemoteWindowImpl = (0, showDocument_1.ShowDocumentFeature)((0, progress_1.ProgressFeature)(_RemoteWindowImpl));
    var BulkRegistration;
    (function(BulkRegistration2) {
      function create() {
        return new BulkRegistrationImpl();
      }
      BulkRegistration2.create = create;
    })(BulkRegistration || (exports.BulkRegistration = BulkRegistration = {}));
    var BulkRegistrationImpl = class {
      constructor() {
        this._registrations = [];
        this._registered = /* @__PURE__ */ new Set();
      }
      add(type, registerOptions) {
        const method = Is.string(type) ? type : type.method;
        if (this._registered.has(method)) {
          throw new Error(`${method} is already added to this registration`);
        }
        const id = UUID.generateUuid();
        this._registrations.push({
          id,
          method,
          registerOptions: registerOptions || {}
        });
        this._registered.add(method);
      }
      asRegistrationParams() {
        return {
          registrations: this._registrations
        };
      }
    };
    var BulkUnregistration;
    (function(BulkUnregistration2) {
      function create() {
        return new BulkUnregistrationImpl(void 0, []);
      }
      BulkUnregistration2.create = create;
    })(BulkUnregistration || (exports.BulkUnregistration = BulkUnregistration = {}));
    var BulkUnregistrationImpl = class {
      constructor(_connection, unregistrations) {
        this._connection = _connection;
        this._unregistrations = /* @__PURE__ */ new Map();
        unregistrations.forEach((unregistration) => {
          this._unregistrations.set(unregistration.method, unregistration);
        });
      }
      get isAttached() {
        return !!this._connection;
      }
      attach(connection2) {
        this._connection = connection2;
      }
      add(unregistration) {
        this._unregistrations.set(unregistration.method, unregistration);
      }
      dispose() {
        let unregistrations = [];
        for (let unregistration of this._unregistrations.values()) {
          unregistrations.push(unregistration);
        }
        let params = {
          unregisterations: unregistrations
        };
        this._connection.sendRequest(vscode_languageserver_protocol_1.UnregistrationRequest.type, params).catch(() => {
          this._connection.console.info(`Bulk unregistration failed.`);
        });
      }
      disposeSingle(arg) {
        const method = Is.string(arg) ? arg : arg.method;
        const unregistration = this._unregistrations.get(method);
        if (!unregistration) {
          return false;
        }
        let params = {
          unregisterations: [unregistration]
        };
        this._connection.sendRequest(vscode_languageserver_protocol_1.UnregistrationRequest.type, params).then(() => {
          this._unregistrations.delete(method);
        }, (_error) => {
          this._connection.console.info(`Un-registering request handler for ${unregistration.id} failed.`);
        });
        return true;
      }
    };
    var RemoteClientImpl = class {
      attach(connection2) {
        this._connection = connection2;
      }
      get connection() {
        if (!this._connection) {
          throw new Error("Remote is not attached to a connection yet.");
        }
        return this._connection;
      }
      initialize(_capabilities) {
      }
      fillServerCapabilities(_capabilities) {
      }
      register(typeOrRegistrations, registerOptionsOrType, registerOptions) {
        if (typeOrRegistrations instanceof BulkRegistrationImpl) {
          return this.registerMany(typeOrRegistrations);
        } else if (typeOrRegistrations instanceof BulkUnregistrationImpl) {
          return this.registerSingle1(typeOrRegistrations, registerOptionsOrType, registerOptions);
        } else {
          return this.registerSingle2(typeOrRegistrations, registerOptionsOrType);
        }
      }
      registerSingle1(unregistration, type, registerOptions) {
        const method = Is.string(type) ? type : type.method;
        const id = UUID.generateUuid();
        let params = {
          registrations: [{ id, method, registerOptions: registerOptions || {} }]
        };
        if (!unregistration.isAttached) {
          unregistration.attach(this.connection);
        }
        return this.connection.sendRequest(vscode_languageserver_protocol_1.RegistrationRequest.type, params).then((_result) => {
          unregistration.add({ id, method });
          return unregistration;
        }, (_error) => {
          this.connection.console.info(`Registering request handler for ${method} failed.`);
          return Promise.reject(_error);
        });
      }
      registerSingle2(type, registerOptions) {
        const method = Is.string(type) ? type : type.method;
        const id = UUID.generateUuid();
        let params = {
          registrations: [{ id, method, registerOptions: registerOptions || {} }]
        };
        return this.connection.sendRequest(vscode_languageserver_protocol_1.RegistrationRequest.type, params).then((_result) => {
          return vscode_languageserver_protocol_1.Disposable.create(() => {
            this.unregisterSingle(id, method).catch(() => {
              this.connection.console.info(`Un-registering capability with id ${id} failed.`);
            });
          });
        }, (_error) => {
          this.connection.console.info(`Registering request handler for ${method} failed.`);
          return Promise.reject(_error);
        });
      }
      unregisterSingle(id, method) {
        let params = {
          unregisterations: [{ id, method }]
        };
        return this.connection.sendRequest(vscode_languageserver_protocol_1.UnregistrationRequest.type, params).catch(() => {
          this.connection.console.info(`Un-registering request handler for ${id} failed.`);
        });
      }
      registerMany(registrations) {
        let params = registrations.asRegistrationParams();
        return this.connection.sendRequest(vscode_languageserver_protocol_1.RegistrationRequest.type, params).then(() => {
          return new BulkUnregistrationImpl(this._connection, params.registrations.map((registration) => {
            return { id: registration.id, method: registration.method };
          }));
        }, (_error) => {
          this.connection.console.info(`Bulk registration failed.`);
          return Promise.reject(_error);
        });
      }
    };
    var _RemoteWorkspaceImpl = class {
      constructor() {
      }
      attach(connection2) {
        this._connection = connection2;
      }
      get connection() {
        if (!this._connection) {
          throw new Error("Remote is not attached to a connection yet.");
        }
        return this._connection;
      }
      initialize(_capabilities) {
      }
      fillServerCapabilities(_capabilities) {
      }
      applyEdit(paramOrEdit) {
        function isApplyWorkspaceEditParams(value) {
          return value && !!value.edit;
        }
        let params = isApplyWorkspaceEditParams(paramOrEdit) ? paramOrEdit : { edit: paramOrEdit };
        return this.connection.sendRequest(vscode_languageserver_protocol_1.ApplyWorkspaceEditRequest.type, params);
      }
    };
    var RemoteWorkspaceImpl = (0, fileOperations_1.FileOperationsFeature)((0, workspaceFolder_1.WorkspaceFoldersFeature)((0, configuration_1.ConfigurationFeature)(_RemoteWorkspaceImpl)));
    var TracerImpl = class {
      constructor() {
        this._trace = vscode_languageserver_protocol_1.Trace.Off;
      }
      attach(connection2) {
        this._connection = connection2;
      }
      get connection() {
        if (!this._connection) {
          throw new Error("Remote is not attached to a connection yet.");
        }
        return this._connection;
      }
      initialize(_capabilities) {
      }
      fillServerCapabilities(_capabilities) {
      }
      set trace(value) {
        this._trace = value;
      }
      log(message, verbose) {
        if (this._trace === vscode_languageserver_protocol_1.Trace.Off) {
          return;
        }
        this.connection.sendNotification(vscode_languageserver_protocol_1.LogTraceNotification.type, {
          message,
          verbose: this._trace === vscode_languageserver_protocol_1.Trace.Verbose ? verbose : void 0
        }).catch(() => {
        });
      }
    };
    var TelemetryImpl = class {
      constructor() {
      }
      attach(connection2) {
        this._connection = connection2;
      }
      get connection() {
        if (!this._connection) {
          throw new Error("Remote is not attached to a connection yet.");
        }
        return this._connection;
      }
      initialize(_capabilities) {
      }
      fillServerCapabilities(_capabilities) {
      }
      logEvent(data) {
        this.connection.sendNotification(vscode_languageserver_protocol_1.TelemetryEventNotification.type, data).catch(() => {
          this.connection.console.log(`Sending TelemetryEventNotification failed`);
        });
      }
    };
    var _LanguagesImpl = class {
      constructor() {
      }
      attach(connection2) {
        this._connection = connection2;
      }
      get connection() {
        if (!this._connection) {
          throw new Error("Remote is not attached to a connection yet.");
        }
        return this._connection;
      }
      initialize(_capabilities) {
      }
      fillServerCapabilities(_capabilities) {
      }
      attachWorkDoneProgress(params) {
        return (0, progress_1.attachWorkDone)(this.connection, params);
      }
      attachPartialResultProgress(_type, params) {
        return (0, progress_1.attachPartialResult)(this.connection, params);
      }
    };
    exports._LanguagesImpl = _LanguagesImpl;
    var LanguagesImpl = (0, foldingRange_1.FoldingRangeFeature)((0, moniker_1.MonikerFeature)((0, diagnostic_1.DiagnosticFeature)((0, inlayHint_1.InlayHintFeature)((0, inlineValue_1.InlineValueFeature)((0, typeHierarchy_1.TypeHierarchyFeature)((0, linkedEditingRange_1.LinkedEditingRangeFeature)((0, semanticTokens_1.SemanticTokensFeature)((0, callHierarchy_1.CallHierarchyFeature)(_LanguagesImpl)))))))));
    var _NotebooksImpl = class {
      constructor() {
      }
      attach(connection2) {
        this._connection = connection2;
      }
      get connection() {
        if (!this._connection) {
          throw new Error("Remote is not attached to a connection yet.");
        }
        return this._connection;
      }
      initialize(_capabilities) {
      }
      fillServerCapabilities(_capabilities) {
      }
      attachWorkDoneProgress(params) {
        return (0, progress_1.attachWorkDone)(this.connection, params);
      }
      attachPartialResultProgress(_type, params) {
        return (0, progress_1.attachPartialResult)(this.connection, params);
      }
    };
    exports._NotebooksImpl = _NotebooksImpl;
    var NotebooksImpl = (0, notebook_1.NotebookSyncFeature)(_NotebooksImpl);
    function combineConsoleFeatures(one, two) {
      return function(Base) {
        return two(one(Base));
      };
    }
    exports.combineConsoleFeatures = combineConsoleFeatures;
    function combineTelemetryFeatures(one, two) {
      return function(Base) {
        return two(one(Base));
      };
    }
    exports.combineTelemetryFeatures = combineTelemetryFeatures;
    function combineTracerFeatures(one, two) {
      return function(Base) {
        return two(one(Base));
      };
    }
    exports.combineTracerFeatures = combineTracerFeatures;
    function combineClientFeatures(one, two) {
      return function(Base) {
        return two(one(Base));
      };
    }
    exports.combineClientFeatures = combineClientFeatures;
    function combineWindowFeatures(one, two) {
      return function(Base) {
        return two(one(Base));
      };
    }
    exports.combineWindowFeatures = combineWindowFeatures;
    function combineWorkspaceFeatures(one, two) {
      return function(Base) {
        return two(one(Base));
      };
    }
    exports.combineWorkspaceFeatures = combineWorkspaceFeatures;
    function combineLanguagesFeatures(one, two) {
      return function(Base) {
        return two(one(Base));
      };
    }
    exports.combineLanguagesFeatures = combineLanguagesFeatures;
    function combineNotebooksFeatures(one, two) {
      return function(Base) {
        return two(one(Base));
      };
    }
    exports.combineNotebooksFeatures = combineNotebooksFeatures;
    function combineFeatures(one, two) {
      function combine(one2, two2, func) {
        if (one2 && two2) {
          return func(one2, two2);
        } else if (one2) {
          return one2;
        } else {
          return two2;
        }
      }
      let result = {
        __brand: "features",
        console: combine(one.console, two.console, combineConsoleFeatures),
        tracer: combine(one.tracer, two.tracer, combineTracerFeatures),
        telemetry: combine(one.telemetry, two.telemetry, combineTelemetryFeatures),
        client: combine(one.client, two.client, combineClientFeatures),
        window: combine(one.window, two.window, combineWindowFeatures),
        workspace: combine(one.workspace, two.workspace, combineWorkspaceFeatures),
        languages: combine(one.languages, two.languages, combineLanguagesFeatures),
        notebooks: combine(one.notebooks, two.notebooks, combineNotebooksFeatures)
      };
      return result;
    }
    exports.combineFeatures = combineFeatures;
    function createConnection2(connectionFactory, watchDog, factories) {
      const logger = factories && factories.console ? new (factories.console(RemoteConsoleImpl))() : new RemoteConsoleImpl();
      const connection2 = connectionFactory(logger);
      logger.rawAttach(connection2);
      const tracer = factories && factories.tracer ? new (factories.tracer(TracerImpl))() : new TracerImpl();
      const telemetry = factories && factories.telemetry ? new (factories.telemetry(TelemetryImpl))() : new TelemetryImpl();
      const client = factories && factories.client ? new (factories.client(RemoteClientImpl))() : new RemoteClientImpl();
      const remoteWindow = factories && factories.window ? new (factories.window(RemoteWindowImpl))() : new RemoteWindowImpl();
      const workspace = factories && factories.workspace ? new (factories.workspace(RemoteWorkspaceImpl))() : new RemoteWorkspaceImpl();
      const languages = factories && factories.languages ? new (factories.languages(LanguagesImpl))() : new LanguagesImpl();
      const notebooks = factories && factories.notebooks ? new (factories.notebooks(NotebooksImpl))() : new NotebooksImpl();
      const allRemotes = [logger, tracer, telemetry, client, remoteWindow, workspace, languages, notebooks];
      function asPromise(value) {
        if (value instanceof Promise) {
          return value;
        } else if (Is.thenable(value)) {
          return new Promise((resolve, reject) => {
            value.then((resolved) => resolve(resolved), (error) => reject(error));
          });
        } else {
          return Promise.resolve(value);
        }
      }
      let shutdownHandler = void 0;
      let initializeHandler = void 0;
      let exitHandler = void 0;
      let protocolConnection = {
        listen: () => connection2.listen(),
        sendRequest: (type, ...params) => connection2.sendRequest(Is.string(type) ? type : type.method, ...params),
        onRequest: (type, handler) => connection2.onRequest(type, handler),
        sendNotification: (type, param) => {
          const method = Is.string(type) ? type : type.method;
          return connection2.sendNotification(method, param);
        },
        onNotification: (type, handler) => connection2.onNotification(type, handler),
        onProgress: connection2.onProgress,
        sendProgress: connection2.sendProgress,
        onInitialize: (handler) => {
          initializeHandler = handler;
          return {
            dispose: () => {
              initializeHandler = void 0;
            }
          };
        },
        onInitialized: (handler) => connection2.onNotification(vscode_languageserver_protocol_1.InitializedNotification.type, handler),
        onShutdown: (handler) => {
          shutdownHandler = handler;
          return {
            dispose: () => {
              shutdownHandler = void 0;
            }
          };
        },
        onExit: (handler) => {
          exitHandler = handler;
          return {
            dispose: () => {
              exitHandler = void 0;
            }
          };
        },
        get console() {
          return logger;
        },
        get telemetry() {
          return telemetry;
        },
        get tracer() {
          return tracer;
        },
        get client() {
          return client;
        },
        get window() {
          return remoteWindow;
        },
        get workspace() {
          return workspace;
        },
        get languages() {
          return languages;
        },
        get notebooks() {
          return notebooks;
        },
        onDidChangeConfiguration: (handler) => connection2.onNotification(vscode_languageserver_protocol_1.DidChangeConfigurationNotification.type, handler),
        onDidChangeWatchedFiles: (handler) => connection2.onNotification(vscode_languageserver_protocol_1.DidChangeWatchedFilesNotification.type, handler),
        __textDocumentSync: void 0,
        onDidOpenTextDocument: (handler) => connection2.onNotification(vscode_languageserver_protocol_1.DidOpenTextDocumentNotification.type, handler),
        onDidChangeTextDocument: (handler) => connection2.onNotification(vscode_languageserver_protocol_1.DidChangeTextDocumentNotification.type, handler),
        onDidCloseTextDocument: (handler) => connection2.onNotification(vscode_languageserver_protocol_1.DidCloseTextDocumentNotification.type, handler),
        onWillSaveTextDocument: (handler) => connection2.onNotification(vscode_languageserver_protocol_1.WillSaveTextDocumentNotification.type, handler),
        onWillSaveTextDocumentWaitUntil: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.WillSaveTextDocumentWaitUntilRequest.type, handler),
        onDidSaveTextDocument: (handler) => connection2.onNotification(vscode_languageserver_protocol_1.DidSaveTextDocumentNotification.type, handler),
        sendDiagnostics: (params) => connection2.sendNotification(vscode_languageserver_protocol_1.PublishDiagnosticsNotification.type, params),
        onHover: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.HoverRequest.type, (params, cancel) => {
          return handler(params, cancel, (0, progress_1.attachWorkDone)(connection2, params), void 0);
        }),
        onCompletion: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.CompletionRequest.type, (params, cancel) => {
          return handler(params, cancel, (0, progress_1.attachWorkDone)(connection2, params), (0, progress_1.attachPartialResult)(connection2, params));
        }),
        onCompletionResolve: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.CompletionResolveRequest.type, handler),
        onSignatureHelp: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.SignatureHelpRequest.type, (params, cancel) => {
          return handler(params, cancel, (0, progress_1.attachWorkDone)(connection2, params), void 0);
        }),
        onDeclaration: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.DeclarationRequest.type, (params, cancel) => {
          return handler(params, cancel, (0, progress_1.attachWorkDone)(connection2, params), (0, progress_1.attachPartialResult)(connection2, params));
        }),
        onDefinition: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.DefinitionRequest.type, (params, cancel) => {
          return handler(params, cancel, (0, progress_1.attachWorkDone)(connection2, params), (0, progress_1.attachPartialResult)(connection2, params));
        }),
        onTypeDefinition: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.TypeDefinitionRequest.type, (params, cancel) => {
          return handler(params, cancel, (0, progress_1.attachWorkDone)(connection2, params), (0, progress_1.attachPartialResult)(connection2, params));
        }),
        onImplementation: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.ImplementationRequest.type, (params, cancel) => {
          return handler(params, cancel, (0, progress_1.attachWorkDone)(connection2, params), (0, progress_1.attachPartialResult)(connection2, params));
        }),
        onReferences: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.ReferencesRequest.type, (params, cancel) => {
          return handler(params, cancel, (0, progress_1.attachWorkDone)(connection2, params), (0, progress_1.attachPartialResult)(connection2, params));
        }),
        onDocumentHighlight: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.DocumentHighlightRequest.type, (params, cancel) => {
          return handler(params, cancel, (0, progress_1.attachWorkDone)(connection2, params), (0, progress_1.attachPartialResult)(connection2, params));
        }),
        onDocumentSymbol: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.DocumentSymbolRequest.type, (params, cancel) => {
          return handler(params, cancel, (0, progress_1.attachWorkDone)(connection2, params), (0, progress_1.attachPartialResult)(connection2, params));
        }),
        onWorkspaceSymbol: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.WorkspaceSymbolRequest.type, (params, cancel) => {
          return handler(params, cancel, (0, progress_1.attachWorkDone)(connection2, params), (0, progress_1.attachPartialResult)(connection2, params));
        }),
        onWorkspaceSymbolResolve: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.WorkspaceSymbolResolveRequest.type, handler),
        onCodeAction: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.CodeActionRequest.type, (params, cancel) => {
          return handler(params, cancel, (0, progress_1.attachWorkDone)(connection2, params), (0, progress_1.attachPartialResult)(connection2, params));
        }),
        onCodeActionResolve: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.CodeActionResolveRequest.type, (params, cancel) => {
          return handler(params, cancel);
        }),
        onCodeLens: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.CodeLensRequest.type, (params, cancel) => {
          return handler(params, cancel, (0, progress_1.attachWorkDone)(connection2, params), (0, progress_1.attachPartialResult)(connection2, params));
        }),
        onCodeLensResolve: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.CodeLensResolveRequest.type, (params, cancel) => {
          return handler(params, cancel);
        }),
        onDocumentFormatting: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.DocumentFormattingRequest.type, (params, cancel) => {
          return handler(params, cancel, (0, progress_1.attachWorkDone)(connection2, params), void 0);
        }),
        onDocumentRangeFormatting: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.DocumentRangeFormattingRequest.type, (params, cancel) => {
          return handler(params, cancel, (0, progress_1.attachWorkDone)(connection2, params), void 0);
        }),
        onDocumentOnTypeFormatting: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.DocumentOnTypeFormattingRequest.type, (params, cancel) => {
          return handler(params, cancel);
        }),
        onRenameRequest: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.RenameRequest.type, (params, cancel) => {
          return handler(params, cancel, (0, progress_1.attachWorkDone)(connection2, params), void 0);
        }),
        onPrepareRename: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.PrepareRenameRequest.type, (params, cancel) => {
          return handler(params, cancel);
        }),
        onDocumentLinks: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.DocumentLinkRequest.type, (params, cancel) => {
          return handler(params, cancel, (0, progress_1.attachWorkDone)(connection2, params), (0, progress_1.attachPartialResult)(connection2, params));
        }),
        onDocumentLinkResolve: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.DocumentLinkResolveRequest.type, (params, cancel) => {
          return handler(params, cancel);
        }),
        onDocumentColor: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.DocumentColorRequest.type, (params, cancel) => {
          return handler(params, cancel, (0, progress_1.attachWorkDone)(connection2, params), (0, progress_1.attachPartialResult)(connection2, params));
        }),
        onColorPresentation: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.ColorPresentationRequest.type, (params, cancel) => {
          return handler(params, cancel, (0, progress_1.attachWorkDone)(connection2, params), (0, progress_1.attachPartialResult)(connection2, params));
        }),
        onFoldingRanges: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.FoldingRangeRequest.type, (params, cancel) => {
          return handler(params, cancel, (0, progress_1.attachWorkDone)(connection2, params), (0, progress_1.attachPartialResult)(connection2, params));
        }),
        onSelectionRanges: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.SelectionRangeRequest.type, (params, cancel) => {
          return handler(params, cancel, (0, progress_1.attachWorkDone)(connection2, params), (0, progress_1.attachPartialResult)(connection2, params));
        }),
        onExecuteCommand: (handler) => connection2.onRequest(vscode_languageserver_protocol_1.ExecuteCommandRequest.type, (params, cancel) => {
          return handler(params, cancel, (0, progress_1.attachWorkDone)(connection2, params), void 0);
        }),
        dispose: () => connection2.dispose()
      };
      for (let remote of allRemotes) {
        remote.attach(protocolConnection);
      }
      connection2.onRequest(vscode_languageserver_protocol_1.InitializeRequest.type, (params) => {
        watchDog.initialize(params);
        if (Is.string(params.trace)) {
          tracer.trace = vscode_languageserver_protocol_1.Trace.fromString(params.trace);
        }
        for (let remote of allRemotes) {
          remote.initialize(params.capabilities);
        }
        if (initializeHandler) {
          let result = initializeHandler(params, new vscode_languageserver_protocol_1.CancellationTokenSource().token, (0, progress_1.attachWorkDone)(connection2, params), void 0);
          return asPromise(result).then((value) => {
            if (value instanceof vscode_languageserver_protocol_1.ResponseError) {
              return value;
            }
            let result2 = value;
            if (!result2) {
              result2 = { capabilities: {} };
            }
            let capabilities = result2.capabilities;
            if (!capabilities) {
              capabilities = {};
              result2.capabilities = capabilities;
            }
            if (capabilities.textDocumentSync === void 0 || capabilities.textDocumentSync === null) {
              capabilities.textDocumentSync = Is.number(protocolConnection.__textDocumentSync) ? protocolConnection.__textDocumentSync : vscode_languageserver_protocol_1.TextDocumentSyncKind.None;
            } else if (!Is.number(capabilities.textDocumentSync) && !Is.number(capabilities.textDocumentSync.change)) {
              capabilities.textDocumentSync.change = Is.number(protocolConnection.__textDocumentSync) ? protocolConnection.__textDocumentSync : vscode_languageserver_protocol_1.TextDocumentSyncKind.None;
            }
            for (let remote of allRemotes) {
              remote.fillServerCapabilities(capabilities);
            }
            return result2;
          });
        } else {
          let result = { capabilities: { textDocumentSync: vscode_languageserver_protocol_1.TextDocumentSyncKind.None } };
          for (let remote of allRemotes) {
            remote.fillServerCapabilities(result.capabilities);
          }
          return result;
        }
      });
      connection2.onRequest(vscode_languageserver_protocol_1.ShutdownRequest.type, () => {
        watchDog.shutdownReceived = true;
        if (shutdownHandler) {
          return shutdownHandler(new vscode_languageserver_protocol_1.CancellationTokenSource().token);
        } else {
          return void 0;
        }
      });
      connection2.onNotification(vscode_languageserver_protocol_1.ExitNotification.type, () => {
        try {
          if (exitHandler) {
            exitHandler();
          }
        } finally {
          if (watchDog.shutdownReceived) {
            watchDog.exit(0);
          } else {
            watchDog.exit(1);
          }
        }
      });
      connection2.onNotification(vscode_languageserver_protocol_1.SetTraceNotification.type, (params) => {
        tracer.trace = vscode_languageserver_protocol_1.Trace.fromString(params.value);
      });
      return protocolConnection;
    }
    exports.createConnection = createConnection2;
  }
});

// node_modules/vscode-languageserver/lib/node/files.js
var require_files = __commonJS({
  "node_modules/vscode-languageserver/lib/node/files.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.resolveModulePath = exports.FileSystem = exports.resolveGlobalYarnPath = exports.resolveGlobalNodePath = exports.resolve = exports.uriToFilePath = void 0;
    var url = __require("url");
    var path5 = __require("path");
    var fs6 = __require("fs");
    var child_process_1 = __require("child_process");
    function uriToFilePath(uri) {
      let parsed = url.parse(uri);
      if (parsed.protocol !== "file:" || !parsed.path) {
        return void 0;
      }
      let segments = parsed.path.split("/");
      for (var i = 0, len = segments.length; i < len; i++) {
        segments[i] = decodeURIComponent(segments[i]);
      }
      if (process.platform === "win32" && segments.length > 1) {
        let first = segments[0];
        let second = segments[1];
        if (first.length === 0 && second.length > 1 && second[1] === ":") {
          segments.shift();
        }
      }
      return path5.normalize(segments.join("/"));
    }
    exports.uriToFilePath = uriToFilePath;
    function isWindows() {
      return process.platform === "win32";
    }
    function resolve(moduleName, nodePath, cwd, tracer) {
      const nodePathKey = "NODE_PATH";
      const app = [
        "var p = process;",
        "p.on('message',function(m){",
        "if(m.c==='e'){",
        "p.exit(0);",
        "}",
        "else if(m.c==='rs'){",
        "try{",
        "var r=require.resolve(m.a);",
        "p.send({c:'r',s:true,r:r});",
        "}",
        "catch(err){",
        "p.send({c:'r',s:false});",
        "}",
        "}",
        "});"
      ].join("");
      return new Promise((resolve2, reject) => {
        let env = process.env;
        let newEnv = /* @__PURE__ */ Object.create(null);
        Object.keys(env).forEach((key) => newEnv[key] = env[key]);
        if (nodePath && fs6.existsSync(nodePath)) {
          if (newEnv[nodePathKey]) {
            newEnv[nodePathKey] = nodePath + path5.delimiter + newEnv[nodePathKey];
          } else {
            newEnv[nodePathKey] = nodePath;
          }
          if (tracer) {
            tracer(`NODE_PATH value is: ${newEnv[nodePathKey]}`);
          }
        }
        newEnv["ELECTRON_RUN_AS_NODE"] = "1";
        try {
          let cp = (0, child_process_1.fork)("", [], {
            cwd,
            env: newEnv,
            execArgv: ["-e", app]
          });
          if (cp.pid === void 0) {
            reject(new Error(`Starting process to resolve node module  ${moduleName} failed`));
            return;
          }
          cp.on("error", (error) => {
            reject(error);
          });
          cp.on("message", (message2) => {
            if (message2.c === "r") {
              cp.send({ c: "e" });
              if (message2.s) {
                resolve2(message2.r);
              } else {
                reject(new Error(`Failed to resolve module: ${moduleName}`));
              }
            }
          });
          let message = {
            c: "rs",
            a: moduleName
          };
          cp.send(message);
        } catch (error) {
          reject(error);
        }
      });
    }
    exports.resolve = resolve;
    function resolveGlobalNodePath(tracer) {
      let npmCommand = "npm";
      const env = /* @__PURE__ */ Object.create(null);
      Object.keys(process.env).forEach((key) => env[key] = process.env[key]);
      env["NO_UPDATE_NOTIFIER"] = "true";
      const options = {
        encoding: "utf8",
        env
      };
      if (isWindows()) {
        npmCommand = "npm.cmd";
        options.shell = true;
      }
      let handler = () => {
      };
      try {
        process.on("SIGPIPE", handler);
        let stdout = (0, child_process_1.spawnSync)(npmCommand, ["config", "get", "prefix"], options).stdout;
        if (!stdout) {
          if (tracer) {
            tracer(`'npm config get prefix' didn't return a value.`);
          }
          return void 0;
        }
        let prefix = stdout.trim();
        if (tracer) {
          tracer(`'npm config get prefix' value is: ${prefix}`);
        }
        if (prefix.length > 0) {
          if (isWindows()) {
            return path5.join(prefix, "node_modules");
          } else {
            return path5.join(prefix, "lib", "node_modules");
          }
        }
        return void 0;
      } catch (err) {
        return void 0;
      } finally {
        process.removeListener("SIGPIPE", handler);
      }
    }
    exports.resolveGlobalNodePath = resolveGlobalNodePath;
    function resolveGlobalYarnPath(tracer) {
      let yarnCommand = "yarn";
      let options = {
        encoding: "utf8"
      };
      if (isWindows()) {
        yarnCommand = "yarn.cmd";
        options.shell = true;
      }
      let handler = () => {
      };
      try {
        process.on("SIGPIPE", handler);
        let results = (0, child_process_1.spawnSync)(yarnCommand, ["global", "dir", "--json"], options);
        let stdout = results.stdout;
        if (!stdout) {
          if (tracer) {
            tracer(`'yarn global dir' didn't return a value.`);
            if (results.stderr) {
              tracer(results.stderr);
            }
          }
          return void 0;
        }
        let lines = stdout.trim().split(/\r?\n/);
        for (let line of lines) {
          try {
            let yarn = JSON.parse(line);
            if (yarn.type === "log") {
              return path5.join(yarn.data, "node_modules");
            }
          } catch (e) {
          }
        }
        return void 0;
      } catch (err) {
        return void 0;
      } finally {
        process.removeListener("SIGPIPE", handler);
      }
    }
    exports.resolveGlobalYarnPath = resolveGlobalYarnPath;
    var FileSystem;
    (function(FileSystem2) {
      let _isCaseSensitive = void 0;
      function isCaseSensitive() {
        if (_isCaseSensitive !== void 0) {
          return _isCaseSensitive;
        }
        if (process.platform === "win32") {
          _isCaseSensitive = false;
        } else {
          _isCaseSensitive = !fs6.existsSync(__filename.toUpperCase()) || !fs6.existsSync(__filename.toLowerCase());
        }
        return _isCaseSensitive;
      }
      FileSystem2.isCaseSensitive = isCaseSensitive;
      function isParent(parent, child) {
        if (isCaseSensitive()) {
          return path5.normalize(child).indexOf(path5.normalize(parent)) === 0;
        } else {
          return path5.normalize(child).toLowerCase().indexOf(path5.normalize(parent).toLowerCase()) === 0;
        }
      }
      FileSystem2.isParent = isParent;
    })(FileSystem || (exports.FileSystem = FileSystem = {}));
    function resolveModulePath(workspaceRoot, moduleName, nodePath, tracer) {
      if (nodePath) {
        if (!path5.isAbsolute(nodePath)) {
          nodePath = path5.join(workspaceRoot, nodePath);
        }
        return resolve(moduleName, nodePath, nodePath, tracer).then((value) => {
          if (FileSystem.isParent(nodePath, value)) {
            return value;
          } else {
            return Promise.reject(new Error(`Failed to load ${moduleName} from node path location.`));
          }
        }).then(void 0, (_error) => {
          return resolve(moduleName, resolveGlobalNodePath(tracer), workspaceRoot, tracer);
        });
      } else {
        return resolve(moduleName, resolveGlobalNodePath(tracer), workspaceRoot, tracer);
      }
    }
    exports.resolveModulePath = resolveModulePath;
  }
});

// node_modules/vscode-languageserver-protocol/node.js
var require_node2 = __commonJS({
  "node_modules/vscode-languageserver-protocol/node.js"(exports, module) {
    "use strict";
    module.exports = require_main3();
  }
});

// node_modules/vscode-languageserver/lib/common/inlineCompletion.proposed.js
var require_inlineCompletion_proposed = __commonJS({
  "node_modules/vscode-languageserver/lib/common/inlineCompletion.proposed.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.InlineCompletionFeature = void 0;
    var vscode_languageserver_protocol_1 = require_main3();
    var InlineCompletionFeature = (Base) => {
      return class extends Base {
        get inlineCompletion() {
          return {
            on: (handler) => {
              return this.connection.onRequest(vscode_languageserver_protocol_1.InlineCompletionRequest.type, (params, cancel) => {
                return handler(params, cancel, this.attachWorkDoneProgress(params));
              });
            }
          };
        }
      };
    };
    exports.InlineCompletionFeature = InlineCompletionFeature;
  }
});

// node_modules/vscode-languageserver/lib/common/api.js
var require_api3 = __commonJS({
  "node_modules/vscode-languageserver/lib/common/api.js"(exports) {
    "use strict";
    var __createBinding = exports && exports.__createBinding || (Object.create ? (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      var desc = Object.getOwnPropertyDescriptor(m, k);
      if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function() {
          return m[k];
        } };
      }
      Object.defineProperty(o, k2, desc);
    }) : (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o[k2] = m[k];
    }));
    var __exportStar = exports && exports.__exportStar || function(m, exports2) {
      for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports2, p)) __createBinding(exports2, m, p);
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ProposedFeatures = exports.NotebookDocuments = exports.TextDocuments = exports.SemanticTokensBuilder = void 0;
    var semanticTokens_1 = require_semanticTokens();
    Object.defineProperty(exports, "SemanticTokensBuilder", { enumerable: true, get: function() {
      return semanticTokens_1.SemanticTokensBuilder;
    } });
    var ic = require_inlineCompletion_proposed();
    __exportStar(require_main3(), exports);
    var textDocuments_1 = require_textDocuments();
    Object.defineProperty(exports, "TextDocuments", { enumerable: true, get: function() {
      return textDocuments_1.TextDocuments;
    } });
    var notebook_1 = require_notebook();
    Object.defineProperty(exports, "NotebookDocuments", { enumerable: true, get: function() {
      return notebook_1.NotebookDocuments;
    } });
    __exportStar(require_server(), exports);
    var ProposedFeatures2;
    (function(ProposedFeatures3) {
      ProposedFeatures3.all = {
        __brand: "features",
        languages: ic.InlineCompletionFeature
      };
    })(ProposedFeatures2 || (exports.ProposedFeatures = ProposedFeatures2 = {}));
  }
});

// node_modules/vscode-languageserver/lib/node/main.js
var require_main4 = __commonJS({
  "node_modules/vscode-languageserver/lib/node/main.js"(exports) {
    "use strict";
    var __createBinding = exports && exports.__createBinding || (Object.create ? (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      var desc = Object.getOwnPropertyDescriptor(m, k);
      if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function() {
          return m[k];
        } };
      }
      Object.defineProperty(o, k2, desc);
    }) : (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o[k2] = m[k];
    }));
    var __exportStar = exports && exports.__exportStar || function(m, exports2) {
      for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports2, p)) __createBinding(exports2, m, p);
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.createConnection = exports.Files = void 0;
    var node_util_1 = __require("node:util");
    var Is = require_is();
    var server_1 = require_server();
    var fm = require_files();
    var node_1 = require_node2();
    __exportStar(require_node2(), exports);
    __exportStar(require_api3(), exports);
    var Files;
    (function(Files2) {
      Files2.uriToFilePath = fm.uriToFilePath;
      Files2.resolveGlobalNodePath = fm.resolveGlobalNodePath;
      Files2.resolveGlobalYarnPath = fm.resolveGlobalYarnPath;
      Files2.resolve = fm.resolve;
      Files2.resolveModulePath = fm.resolveModulePath;
    })(Files || (exports.Files = Files = {}));
    var _protocolConnection;
    function endProtocolConnection() {
      if (_protocolConnection === void 0) {
        return;
      }
      try {
        _protocolConnection.end();
      } catch (_err) {
      }
    }
    var _shutdownReceived = false;
    var exitTimer = void 0;
    function setupExitTimer() {
      const argName = "--clientProcessId";
      function runTimer(value) {
        try {
          let processId = parseInt(value);
          if (!isNaN(processId)) {
            exitTimer = setInterval(() => {
              try {
                process.kill(processId, 0);
              } catch (ex) {
                endProtocolConnection();
                process.exit(_shutdownReceived ? 0 : 1);
              }
            }, 3e3);
          }
        } catch (e) {
        }
      }
      for (let i = 2; i < process.argv.length; i++) {
        let arg = process.argv[i];
        if (arg === argName && i + 1 < process.argv.length) {
          runTimer(process.argv[i + 1]);
          return;
        } else {
          let args = arg.split("=");
          if (args[0] === argName) {
            runTimer(args[1]);
          }
        }
      }
    }
    setupExitTimer();
    var watchDog = {
      initialize: (params) => {
        const processId = params.processId;
        if (Is.number(processId) && exitTimer === void 0) {
          setInterval(() => {
            try {
              process.kill(processId, 0);
            } catch (ex) {
              process.exit(_shutdownReceived ? 0 : 1);
            }
          }, 3e3);
        }
      },
      get shutdownReceived() {
        return _shutdownReceived;
      },
      set shutdownReceived(value) {
        _shutdownReceived = value;
      },
      exit: (code) => {
        endProtocolConnection();
        process.exit(code);
      }
    };
    function createConnection2(arg1, arg2, arg3, arg4) {
      let factories;
      let input;
      let output;
      let options;
      if (arg1 !== void 0 && arg1.__brand === "features") {
        factories = arg1;
        arg1 = arg2;
        arg2 = arg3;
        arg3 = arg4;
      }
      if (node_1.ConnectionStrategy.is(arg1) || node_1.ConnectionOptions.is(arg1)) {
        options = arg1;
      } else {
        input = arg1;
        output = arg2;
        options = arg3;
      }
      return _createConnection(input, output, options, factories);
    }
    exports.createConnection = createConnection2;
    function _createConnection(input, output, options, factories) {
      let stdio = false;
      if (!input && !output && process.argv.length > 2) {
        let port = void 0;
        let pipeName = void 0;
        let argv = process.argv.slice(2);
        for (let i = 0; i < argv.length; i++) {
          let arg = argv[i];
          if (arg === "--node-ipc") {
            input = new node_1.IPCMessageReader(process);
            output = new node_1.IPCMessageWriter(process);
            break;
          } else if (arg === "--stdio") {
            stdio = true;
            input = process.stdin;
            output = process.stdout;
            break;
          } else if (arg === "--socket") {
            port = parseInt(argv[i + 1]);
            break;
          } else if (arg === "--pipe") {
            pipeName = argv[i + 1];
            break;
          } else {
            var args = arg.split("=");
            if (args[0] === "--socket") {
              port = parseInt(args[1]);
              break;
            } else if (args[0] === "--pipe") {
              pipeName = args[1];
              break;
            }
          }
        }
        if (port) {
          let transport = (0, node_1.createServerSocketTransport)(port);
          input = transport[0];
          output = transport[1];
        } else if (pipeName) {
          let transport = (0, node_1.createServerPipeTransport)(pipeName);
          input = transport[0];
          output = transport[1];
        }
      }
      var commandLineMessage = "Use arguments of createConnection or set command line parameters: '--node-ipc', '--stdio' or '--socket={number}'";
      if (!input) {
        throw new Error("Connection input stream is not set. " + commandLineMessage);
      }
      if (!output) {
        throw new Error("Connection output stream is not set. " + commandLineMessage);
      }
      if (Is.func(input.read) && Is.func(input.on)) {
        let inputStream = input;
        inputStream.on("end", () => {
          endProtocolConnection();
          process.exit(_shutdownReceived ? 0 : 1);
        });
        inputStream.on("close", () => {
          endProtocolConnection();
          process.exit(_shutdownReceived ? 0 : 1);
        });
      }
      const connectionFactory = (logger) => {
        const result = (0, node_1.createProtocolConnection)(input, output, logger, options);
        if (stdio) {
          patchConsole(logger);
        }
        return result;
      };
      return (0, server_1.createConnection)(connectionFactory, watchDog, factories);
    }
    function patchConsole(logger) {
      function serialize(args) {
        return args.map((arg) => typeof arg === "string" ? arg : (0, node_util_1.inspect)(arg)).join(" ");
      }
      const counters = /* @__PURE__ */ new Map();
      console.assert = function assert(assertion, ...args) {
        if (assertion) {
          return;
        }
        if (args.length === 0) {
          logger.error("Assertion failed");
        } else {
          const [message, ...rest] = args;
          logger.error(`Assertion failed: ${message} ${serialize(rest)}`);
        }
      };
      console.count = function count(label = "default") {
        const message = String(label);
        let counter = counters.get(message) ?? 0;
        counter += 1;
        counters.set(message, counter);
        logger.log(`${message}: ${message}`);
      };
      console.countReset = function countReset(label) {
        if (label === void 0) {
          counters.clear();
        } else {
          counters.delete(String(label));
        }
      };
      console.debug = function debug(...args) {
        logger.log(serialize(args));
      };
      console.dir = function dir(arg, options) {
        logger.log((0, node_util_1.inspect)(arg, options));
      };
      console.log = function log(...args) {
        logger.log(serialize(args));
      };
      console.error = function error(...args) {
        logger.error(serialize(args));
      };
      console.trace = function trace(...args) {
        const stack = new Error().stack.replace(/(.+\n){2}/, "");
        let message = "Trace";
        if (args.length !== 0) {
          message += `: ${serialize(args)}`;
        }
        logger.log(`${message}
${stack}`);
      };
      console.warn = function warn(...args) {
        logger.warn(serialize(args));
      };
    }
  }
});

// node_modules/vscode-languageserver/node.js
var require_node3 = __commonJS({
  "node_modules/vscode-languageserver/node.js"(exports, module) {
    "use strict";
    module.exports = require_main4();
  }
});

// src/server.ts
var import_node8 = __toESM(require_node3(), 1);
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath as fileURLToPath2 } from "node:url";
import path4 from "node:path";

// src/utils/position.ts
var negotiatedEncoding = "utf-16";
function setEncoding(encoding) {
  negotiatedEncoding = encoding;
}
function utf16ColToUtf8(lineText, utf16Col) {
  if (utf16Col <= 0) return 0;
  const clamped = Math.min(utf16Col, lineText.length);
  let isAscii = true;
  for (let i = 0; i < clamped; i++) {
    if (lineText.charCodeAt(i) >= 128) {
      isAscii = false;
      break;
    }
  }
  if (isAscii) return clamped;
  return Buffer.byteLength(lineText.slice(0, clamped), "utf8");
}
function utf8ColToUtf16(lineText, utf8Col) {
  if (utf8Col <= 0) return 0;
  let bytes = 0;
  let i = 0;
  while (i < lineText.length && bytes < utf8Col) {
    const cp = lineText.codePointAt(i);
    const charBytes = cp <= 127 ? 1 : cp <= 2047 ? 2 : cp <= 65535 ? 3 : 4;
    const charUnits = cp > 65535 ? 2 : 1;
    if (bytes + charBytes > utf8Col) break;
    bytes += charBytes;
    i += charUnits;
  }
  return i;
}
function lspPosToTsPoint(position, sourceText) {
  if (negotiatedEncoding === "utf-8" && sourceText !== void 0) {
    const lineText = sourceText.split(/\r?\n/)[position.line];
    if (lineText !== void 0) {
      return {
        row: position.line,
        column: utf8ColToUtf16(lineText, position.character)
      };
    }
  }
  return {
    row: position.line,
    column: position.character
  };
}
function nodeToRange(node, sourceText) {
  const lines = sourceText !== void 0 && negotiatedEncoding === "utf-8" ? sourceText.split(/\r?\n/) : void 0;
  return {
    start: tsPointToLsp(node.startPosition, lines),
    end: tsPointToLsp(node.endPosition, lines)
  };
}
function tsPointToLsp(point, linesOrText) {
  if (negotiatedEncoding === "utf-8" && linesOrText !== void 0) {
    const lineText = Array.isArray(linesOrText) ? linesOrText[point.row] : linesOrText.split(/\r?\n/)[point.row];
    if (lineText !== void 0) {
      return {
        line: point.row,
        character: utf16ColToUtf8(lineText, point.column)
      };
    }
  }
  return {
    line: point.row,
    character: point.column
  };
}

// src/documents.ts
var import_node = __toESM(require_node3(), 1);

// node_modules/vscode-languageserver-textdocument/lib/esm/main.js
var FullTextDocument = class _FullTextDocument {
  constructor(uri, languageId, version, content) {
    this._uri = uri;
    this._languageId = languageId;
    this._version = version;
    this._content = content;
    this._lineOffsets = void 0;
  }
  get uri() {
    return this._uri;
  }
  get languageId() {
    return this._languageId;
  }
  get version() {
    return this._version;
  }
  getText(range) {
    if (range) {
      const start = this.offsetAt(range.start);
      const end = this.offsetAt(range.end);
      return this._content.substring(start, end);
    }
    return this._content;
  }
  update(changes, version) {
    for (const change of changes) {
      if (_FullTextDocument.isIncremental(change)) {
        const range = getWellformedRange(change.range);
        const startOffset = this.offsetAt(range.start);
        const endOffset = this.offsetAt(range.end);
        this._content = this._content.substring(0, startOffset) + change.text + this._content.substring(endOffset, this._content.length);
        const startLine = Math.max(range.start.line, 0);
        const endLine = Math.max(range.end.line, 0);
        let lineOffsets = this._lineOffsets;
        const addedLineOffsets = computeLineOffsets(change.text, false, startOffset);
        if (endLine - startLine === addedLineOffsets.length) {
          for (let i = 0, len = addedLineOffsets.length; i < len; i++) {
            lineOffsets[i + startLine + 1] = addedLineOffsets[i];
          }
        } else {
          if (addedLineOffsets.length < 1e4) {
            lineOffsets.splice(startLine + 1, endLine - startLine, ...addedLineOffsets);
          } else {
            this._lineOffsets = lineOffsets = lineOffsets.slice(0, startLine + 1).concat(addedLineOffsets, lineOffsets.slice(endLine + 1));
          }
        }
        const diff = change.text.length - (endOffset - startOffset);
        if (diff !== 0) {
          for (let i = startLine + 1 + addedLineOffsets.length, len = lineOffsets.length; i < len; i++) {
            lineOffsets[i] = lineOffsets[i] + diff;
          }
        }
      } else if (_FullTextDocument.isFull(change)) {
        this._content = change.text;
        this._lineOffsets = void 0;
      } else {
        throw new Error("Unknown change event received");
      }
    }
    this._version = version;
  }
  getLineOffsets() {
    if (this._lineOffsets === void 0) {
      this._lineOffsets = computeLineOffsets(this._content, true);
    }
    return this._lineOffsets;
  }
  positionAt(offset) {
    offset = Math.max(Math.min(offset, this._content.length), 0);
    const lineOffsets = this.getLineOffsets();
    let low = 0, high = lineOffsets.length;
    if (high === 0) {
      return { line: 0, character: offset };
    }
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (lineOffsets[mid] > offset) {
        high = mid;
      } else {
        low = mid + 1;
      }
    }
    const line = low - 1;
    offset = this.ensureBeforeEOL(offset, lineOffsets[line]);
    return { line, character: offset - lineOffsets[line] };
  }
  offsetAt(position) {
    const lineOffsets = this.getLineOffsets();
    if (position.line >= lineOffsets.length) {
      return this._content.length;
    } else if (position.line < 0) {
      return 0;
    }
    const lineOffset = lineOffsets[position.line];
    if (position.character <= 0) {
      return lineOffset;
    }
    const nextLineOffset = position.line + 1 < lineOffsets.length ? lineOffsets[position.line + 1] : this._content.length;
    const offset = Math.min(lineOffset + position.character, nextLineOffset);
    return this.ensureBeforeEOL(offset, lineOffset);
  }
  ensureBeforeEOL(offset, lineOffset) {
    while (offset > lineOffset && isEOL(this._content.charCodeAt(offset - 1))) {
      offset--;
    }
    return offset;
  }
  get lineCount() {
    return this.getLineOffsets().length;
  }
  static isIncremental(event) {
    const candidate = event;
    return candidate !== void 0 && candidate !== null && typeof candidate.text === "string" && candidate.range !== void 0 && (candidate.rangeLength === void 0 || typeof candidate.rangeLength === "number");
  }
  static isFull(event) {
    const candidate = event;
    return candidate !== void 0 && candidate !== null && typeof candidate.text === "string" && candidate.range === void 0 && candidate.rangeLength === void 0;
  }
};
var TextDocument;
(function(TextDocument2) {
  function create(uri, languageId, version, content) {
    return new FullTextDocument(uri, languageId, version, content);
  }
  TextDocument2.create = create;
  function update(document, changes, version) {
    if (document instanceof FullTextDocument) {
      document.update(changes, version);
      return document;
    } else {
      throw new Error("TextDocument.update: document must be created by TextDocument.create");
    }
  }
  TextDocument2.update = update;
  function applyEdits(document, edits) {
    const text = document.getText();
    const sortedEdits = mergeSort(edits.map(getWellformedEdit), (a, b) => {
      const diff = a.range.start.line - b.range.start.line;
      if (diff === 0) {
        return a.range.start.character - b.range.start.character;
      }
      return diff;
    });
    let lastModifiedOffset = 0;
    const spans = [];
    for (const e of sortedEdits) {
      const startOffset = document.offsetAt(e.range.start);
      if (startOffset < lastModifiedOffset) {
        throw new Error("Overlapping edit");
      } else if (startOffset > lastModifiedOffset) {
        spans.push(text.substring(lastModifiedOffset, startOffset));
      }
      if (e.newText.length) {
        spans.push(e.newText);
      }
      lastModifiedOffset = document.offsetAt(e.range.end);
    }
    spans.push(text.substr(lastModifiedOffset));
    return spans.join("");
  }
  TextDocument2.applyEdits = applyEdits;
})(TextDocument || (TextDocument = {}));
function mergeSort(data, compare) {
  if (data.length <= 1) {
    return data;
  }
  const p = data.length / 2 | 0;
  const left = data.slice(0, p);
  const right = data.slice(p);
  mergeSort(left, compare);
  mergeSort(right, compare);
  let leftIdx = 0;
  let rightIdx = 0;
  let i = 0;
  while (leftIdx < left.length && rightIdx < right.length) {
    const ret = compare(left[leftIdx], right[rightIdx]);
    if (ret <= 0) {
      data[i++] = left[leftIdx++];
    } else {
      data[i++] = right[rightIdx++];
    }
  }
  while (leftIdx < left.length) {
    data[i++] = left[leftIdx++];
  }
  while (rightIdx < right.length) {
    data[i++] = right[rightIdx++];
  }
  return data;
}
function computeLineOffsets(text, isAtLineStart, textOffset = 0) {
  const result = isAtLineStart ? [textOffset] : [];
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    if (isEOL(ch)) {
      if (ch === 13 && i + 1 < text.length && text.charCodeAt(i + 1) === 10) {
        i++;
      }
      result.push(textOffset + i + 1);
    }
  }
  return result;
}
function isEOL(char) {
  return char === 13 || char === 10;
}
function getWellformedRange(range) {
  const start = range.start;
  const end = range.end;
  if (start.line > end.line || start.line === end.line && start.character > end.character) {
    return { start: end, end: start };
  }
  return range;
}
function getWellformedEdit(textEdit) {
  const range = getWellformedRange(textEdit.range);
  if (range !== textEdit.range) {
    return { newText: textEdit.newText, range };
  }
  return textEdit;
}

// src/documents.ts
import fs2 from "node:fs";

// node_modules/vscode-uri/lib/esm/index.mjs
var LIB;
(() => {
  "use strict";
  var t = { 975: (t2) => {
    function e2(t3) {
      if ("string" != typeof t3) throw new TypeError("Path must be a string. Received " + JSON.stringify(t3));
    }
    function r2(t3, e3) {
      for (var r3, n3 = "", i2 = 0, o2 = -1, s2 = 0, h2 = 0; h2 <= t3.length; ++h2) {
        if (h2 < t3.length) r3 = t3.charCodeAt(h2);
        else {
          if (47 === r3) break;
          r3 = 47;
        }
        if (47 === r3) {
          if (o2 === h2 - 1 || 1 === s2) ;
          else if (o2 !== h2 - 1 && 2 === s2) {
            if (n3.length < 2 || 2 !== i2 || 46 !== n3.charCodeAt(n3.length - 1) || 46 !== n3.charCodeAt(n3.length - 2)) {
              if (n3.length > 2) {
                var a2 = n3.lastIndexOf("/");
                if (a2 !== n3.length - 1) {
                  -1 === a2 ? (n3 = "", i2 = 0) : i2 = (n3 = n3.slice(0, a2)).length - 1 - n3.lastIndexOf("/"), o2 = h2, s2 = 0;
                  continue;
                }
              } else if (2 === n3.length || 1 === n3.length) {
                n3 = "", i2 = 0, o2 = h2, s2 = 0;
                continue;
              }
            }
            e3 && (n3.length > 0 ? n3 += "/.." : n3 = "..", i2 = 2);
          } else n3.length > 0 ? n3 += "/" + t3.slice(o2 + 1, h2) : n3 = t3.slice(o2 + 1, h2), i2 = h2 - o2 - 1;
          o2 = h2, s2 = 0;
        } else 46 === r3 && -1 !== s2 ? ++s2 : s2 = -1;
      }
      return n3;
    }
    var n2 = { resolve: function() {
      for (var t3, n3 = "", i2 = false, o2 = arguments.length - 1; o2 >= -1 && !i2; o2--) {
        var s2;
        o2 >= 0 ? s2 = arguments[o2] : (void 0 === t3 && (t3 = process.cwd()), s2 = t3), e2(s2), 0 !== s2.length && (n3 = s2 + "/" + n3, i2 = 47 === s2.charCodeAt(0));
      }
      return n3 = r2(n3, !i2), i2 ? n3.length > 0 ? "/" + n3 : "/" : n3.length > 0 ? n3 : ".";
    }, normalize: function(t3) {
      if (e2(t3), 0 === t3.length) return ".";
      var n3 = 47 === t3.charCodeAt(0), i2 = 47 === t3.charCodeAt(t3.length - 1);
      return 0 !== (t3 = r2(t3, !n3)).length || n3 || (t3 = "."), t3.length > 0 && i2 && (t3 += "/"), n3 ? "/" + t3 : t3;
    }, isAbsolute: function(t3) {
      return e2(t3), t3.length > 0 && 47 === t3.charCodeAt(0);
    }, join: function() {
      if (0 === arguments.length) return ".";
      for (var t3, r3 = 0; r3 < arguments.length; ++r3) {
        var i2 = arguments[r3];
        e2(i2), i2.length > 0 && (void 0 === t3 ? t3 = i2 : t3 += "/" + i2);
      }
      return void 0 === t3 ? "." : n2.normalize(t3);
    }, relative: function(t3, r3) {
      if (e2(t3), e2(r3), t3 === r3) return "";
      if ((t3 = n2.resolve(t3)) === (r3 = n2.resolve(r3))) return "";
      for (var i2 = 1; i2 < t3.length && 47 === t3.charCodeAt(i2); ++i2) ;
      for (var o2 = t3.length, s2 = o2 - i2, h2 = 1; h2 < r3.length && 47 === r3.charCodeAt(h2); ++h2) ;
      for (var a2 = r3.length - h2, c2 = s2 < a2 ? s2 : a2, f2 = -1, u2 = 0; u2 <= c2; ++u2) {
        if (u2 === c2) {
          if (a2 > c2) {
            if (47 === r3.charCodeAt(h2 + u2)) return r3.slice(h2 + u2 + 1);
            if (0 === u2) return r3.slice(h2 + u2);
          } else s2 > c2 && (47 === t3.charCodeAt(i2 + u2) ? f2 = u2 : 0 === u2 && (f2 = 0));
          break;
        }
        var l2 = t3.charCodeAt(i2 + u2);
        if (l2 !== r3.charCodeAt(h2 + u2)) break;
        47 === l2 && (f2 = u2);
      }
      var g2 = "";
      for (u2 = i2 + f2 + 1; u2 <= o2; ++u2) u2 !== o2 && 47 !== t3.charCodeAt(u2) || (0 === g2.length ? g2 += ".." : g2 += "/..");
      return g2.length > 0 ? g2 + r3.slice(h2 + f2) : (h2 += f2, 47 === r3.charCodeAt(h2) && ++h2, r3.slice(h2));
    }, _makeLong: function(t3) {
      return t3;
    }, dirname: function(t3) {
      if (e2(t3), 0 === t3.length) return ".";
      for (var r3 = t3.charCodeAt(0), n3 = 47 === r3, i2 = -1, o2 = true, s2 = t3.length - 1; s2 >= 1; --s2) if (47 === (r3 = t3.charCodeAt(s2))) {
        if (!o2) {
          i2 = s2;
          break;
        }
      } else o2 = false;
      return -1 === i2 ? n3 ? "/" : "." : n3 && 1 === i2 ? "//" : t3.slice(0, i2);
    }, basename: function(t3, r3) {
      if (void 0 !== r3 && "string" != typeof r3) throw new TypeError('"ext" argument must be a string');
      e2(t3);
      var n3, i2 = 0, o2 = -1, s2 = true;
      if (void 0 !== r3 && r3.length > 0 && r3.length <= t3.length) {
        if (r3.length === t3.length && r3 === t3) return "";
        var h2 = r3.length - 1, a2 = -1;
        for (n3 = t3.length - 1; n3 >= 0; --n3) {
          var c2 = t3.charCodeAt(n3);
          if (47 === c2) {
            if (!s2) {
              i2 = n3 + 1;
              break;
            }
          } else -1 === a2 && (s2 = false, a2 = n3 + 1), h2 >= 0 && (c2 === r3.charCodeAt(h2) ? -1 == --h2 && (o2 = n3) : (h2 = -1, o2 = a2));
        }
        return i2 === o2 ? o2 = a2 : -1 === o2 && (o2 = t3.length), t3.slice(i2, o2);
      }
      for (n3 = t3.length - 1; n3 >= 0; --n3) if (47 === t3.charCodeAt(n3)) {
        if (!s2) {
          i2 = n3 + 1;
          break;
        }
      } else -1 === o2 && (s2 = false, o2 = n3 + 1);
      return -1 === o2 ? "" : t3.slice(i2, o2);
    }, extname: function(t3) {
      e2(t3);
      for (var r3 = -1, n3 = 0, i2 = -1, o2 = true, s2 = 0, h2 = t3.length - 1; h2 >= 0; --h2) {
        var a2 = t3.charCodeAt(h2);
        if (47 !== a2) -1 === i2 && (o2 = false, i2 = h2 + 1), 46 === a2 ? -1 === r3 ? r3 = h2 : 1 !== s2 && (s2 = 1) : -1 !== r3 && (s2 = -1);
        else if (!o2) {
          n3 = h2 + 1;
          break;
        }
      }
      return -1 === r3 || -1 === i2 || 0 === s2 || 1 === s2 && r3 === i2 - 1 && r3 === n3 + 1 ? "" : t3.slice(r3, i2);
    }, format: function(t3) {
      if (null === t3 || "object" != typeof t3) throw new TypeError('The "pathObject" argument must be of type Object. Received type ' + typeof t3);
      return (function(t4, e3) {
        var r3 = e3.dir || e3.root, n3 = e3.base || (e3.name || "") + (e3.ext || "");
        return r3 ? r3 === e3.root ? r3 + n3 : r3 + "/" + n3 : n3;
      })(0, t3);
    }, parse: function(t3) {
      e2(t3);
      var r3 = { root: "", dir: "", base: "", ext: "", name: "" };
      if (0 === t3.length) return r3;
      var n3, i2 = t3.charCodeAt(0), o2 = 47 === i2;
      o2 ? (r3.root = "/", n3 = 1) : n3 = 0;
      for (var s2 = -1, h2 = 0, a2 = -1, c2 = true, f2 = t3.length - 1, u2 = 0; f2 >= n3; --f2) if (47 !== (i2 = t3.charCodeAt(f2))) -1 === a2 && (c2 = false, a2 = f2 + 1), 46 === i2 ? -1 === s2 ? s2 = f2 : 1 !== u2 && (u2 = 1) : -1 !== s2 && (u2 = -1);
      else if (!c2) {
        h2 = f2 + 1;
        break;
      }
      return -1 === s2 || -1 === a2 || 0 === u2 || 1 === u2 && s2 === a2 - 1 && s2 === h2 + 1 ? -1 !== a2 && (r3.base = r3.name = 0 === h2 && o2 ? t3.slice(1, a2) : t3.slice(h2, a2)) : (0 === h2 && o2 ? (r3.name = t3.slice(1, s2), r3.base = t3.slice(1, a2)) : (r3.name = t3.slice(h2, s2), r3.base = t3.slice(h2, a2)), r3.ext = t3.slice(s2, a2)), h2 > 0 ? r3.dir = t3.slice(0, h2 - 1) : o2 && (r3.dir = "/"), r3;
    }, sep: "/", delimiter: ":", win32: null, posix: null };
    n2.posix = n2, t2.exports = n2;
  } }, e = {};
  function r(n2) {
    var i2 = e[n2];
    if (void 0 !== i2) return i2.exports;
    var o2 = e[n2] = { exports: {} };
    return t[n2](o2, o2.exports, r), o2.exports;
  }
  r.d = (t2, e2) => {
    for (var n2 in e2) r.o(e2, n2) && !r.o(t2, n2) && Object.defineProperty(t2, n2, { enumerable: true, get: e2[n2] });
  }, r.o = (t2, e2) => Object.prototype.hasOwnProperty.call(t2, e2), r.r = (t2) => {
    "undefined" != typeof Symbol && Symbol.toStringTag && Object.defineProperty(t2, Symbol.toStringTag, { value: "Module" }), Object.defineProperty(t2, "__esModule", { value: true });
  };
  var n = {};
  let i;
  if (r.r(n), r.d(n, { URI: () => l, Utils: () => I }), "object" == typeof process) i = "win32" === process.platform;
  else if ("object" == typeof navigator) {
    let t2 = navigator.userAgent;
    i = t2.indexOf("Windows") >= 0;
  }
  const o = /^\w[\w\d+.-]*$/, s = /^\//, h = /^\/\//;
  function a(t2, e2) {
    if (!t2.scheme && e2) throw new Error(`[UriError]: Scheme is missing: {scheme: "", authority: "${t2.authority}", path: "${t2.path}", query: "${t2.query}", fragment: "${t2.fragment}"}`);
    if (t2.scheme && !o.test(t2.scheme)) throw new Error("[UriError]: Scheme contains illegal characters.");
    if (t2.path) {
      if (t2.authority) {
        if (!s.test(t2.path)) throw new Error('[UriError]: If a URI contains an authority component, then the path component must either be empty or begin with a slash ("/") character');
      } else if (h.test(t2.path)) throw new Error('[UriError]: If a URI does not contain an authority component, then the path cannot begin with two slash characters ("//")');
    }
  }
  const c = "", f = "/", u = /^(([^:/?#]+?):)?(\/\/([^/?#]*))?([^?#]*)(\?([^#]*))?(#(.*))?/;
  class l {
    static isUri(t2) {
      return t2 instanceof l || !!t2 && "string" == typeof t2.authority && "string" == typeof t2.fragment && "string" == typeof t2.path && "string" == typeof t2.query && "string" == typeof t2.scheme && "string" == typeof t2.fsPath && "function" == typeof t2.with && "function" == typeof t2.toString;
    }
    scheme;
    authority;
    path;
    query;
    fragment;
    constructor(t2, e2, r2, n2, i2, o2 = false) {
      "object" == typeof t2 ? (this.scheme = t2.scheme || c, this.authority = t2.authority || c, this.path = t2.path || c, this.query = t2.query || c, this.fragment = t2.fragment || c) : (this.scheme = /* @__PURE__ */ (function(t3, e3) {
        return t3 || e3 ? t3 : "file";
      })(t2, o2), this.authority = e2 || c, this.path = (function(t3, e3) {
        switch (t3) {
          case "https":
          case "http":
          case "file":
            e3 ? e3[0] !== f && (e3 = f + e3) : e3 = f;
        }
        return e3;
      })(this.scheme, r2 || c), this.query = n2 || c, this.fragment = i2 || c, a(this, o2));
    }
    get fsPath() {
      return v(this, false);
    }
    with(t2) {
      if (!t2) return this;
      let { scheme: e2, authority: r2, path: n2, query: i2, fragment: o2 } = t2;
      return void 0 === e2 ? e2 = this.scheme : null === e2 && (e2 = c), void 0 === r2 ? r2 = this.authority : null === r2 && (r2 = c), void 0 === n2 ? n2 = this.path : null === n2 && (n2 = c), void 0 === i2 ? i2 = this.query : null === i2 && (i2 = c), void 0 === o2 ? o2 = this.fragment : null === o2 && (o2 = c), e2 === this.scheme && r2 === this.authority && n2 === this.path && i2 === this.query && o2 === this.fragment ? this : new d(e2, r2, n2, i2, o2);
    }
    static parse(t2, e2 = false) {
      const r2 = u.exec(t2);
      return r2 ? new d(r2[2] || c, w(r2[4] || c), w(r2[5] || c), w(r2[7] || c), w(r2[9] || c), e2) : new d(c, c, c, c, c);
    }
    static file(t2) {
      let e2 = c;
      if (i && (t2 = t2.replace(/\\/g, f)), t2[0] === f && t2[1] === f) {
        const r2 = t2.indexOf(f, 2);
        -1 === r2 ? (e2 = t2.substring(2), t2 = f) : (e2 = t2.substring(2, r2), t2 = t2.substring(r2) || f);
      }
      return new d("file", e2, t2, c, c);
    }
    static from(t2) {
      const e2 = new d(t2.scheme, t2.authority, t2.path, t2.query, t2.fragment);
      return a(e2, true), e2;
    }
    toString(t2 = false) {
      return b(this, t2);
    }
    toJSON() {
      return this;
    }
    static revive(t2) {
      if (t2) {
        if (t2 instanceof l) return t2;
        {
          const e2 = new d(t2);
          return e2._formatted = t2.external, e2._fsPath = t2._sep === g ? t2.fsPath : null, e2;
        }
      }
      return t2;
    }
  }
  const g = i ? 1 : void 0;
  class d extends l {
    _formatted = null;
    _fsPath = null;
    get fsPath() {
      return this._fsPath || (this._fsPath = v(this, false)), this._fsPath;
    }
    toString(t2 = false) {
      return t2 ? b(this, true) : (this._formatted || (this._formatted = b(this, false)), this._formatted);
    }
    toJSON() {
      const t2 = { $mid: 1 };
      return this._fsPath && (t2.fsPath = this._fsPath, t2._sep = g), this._formatted && (t2.external = this._formatted), this.path && (t2.path = this.path), this.scheme && (t2.scheme = this.scheme), this.authority && (t2.authority = this.authority), this.query && (t2.query = this.query), this.fragment && (t2.fragment = this.fragment), t2;
    }
  }
  const p = { 58: "%3A", 47: "%2F", 63: "%3F", 35: "%23", 91: "%5B", 93: "%5D", 64: "%40", 33: "%21", 36: "%24", 38: "%26", 39: "%27", 40: "%28", 41: "%29", 42: "%2A", 43: "%2B", 44: "%2C", 59: "%3B", 61: "%3D", 32: "%20" };
  function m(t2, e2, r2) {
    let n2, i2 = -1;
    for (let o2 = 0; o2 < t2.length; o2++) {
      const s2 = t2.charCodeAt(o2);
      if (s2 >= 97 && s2 <= 122 || s2 >= 65 && s2 <= 90 || s2 >= 48 && s2 <= 57 || 45 === s2 || 46 === s2 || 95 === s2 || 126 === s2 || e2 && 47 === s2 || r2 && 91 === s2 || r2 && 93 === s2 || r2 && 58 === s2) -1 !== i2 && (n2 += encodeURIComponent(t2.substring(i2, o2)), i2 = -1), void 0 !== n2 && (n2 += t2.charAt(o2));
      else {
        void 0 === n2 && (n2 = t2.substr(0, o2));
        const e3 = p[s2];
        void 0 !== e3 ? (-1 !== i2 && (n2 += encodeURIComponent(t2.substring(i2, o2)), i2 = -1), n2 += e3) : -1 === i2 && (i2 = o2);
      }
    }
    return -1 !== i2 && (n2 += encodeURIComponent(t2.substring(i2))), void 0 !== n2 ? n2 : t2;
  }
  function y(t2) {
    let e2;
    for (let r2 = 0; r2 < t2.length; r2++) {
      const n2 = t2.charCodeAt(r2);
      35 === n2 || 63 === n2 ? (void 0 === e2 && (e2 = t2.substr(0, r2)), e2 += p[n2]) : void 0 !== e2 && (e2 += t2[r2]);
    }
    return void 0 !== e2 ? e2 : t2;
  }
  function v(t2, e2) {
    let r2;
    return r2 = t2.authority && t2.path.length > 1 && "file" === t2.scheme ? `//${t2.authority}${t2.path}` : 47 === t2.path.charCodeAt(0) && (t2.path.charCodeAt(1) >= 65 && t2.path.charCodeAt(1) <= 90 || t2.path.charCodeAt(1) >= 97 && t2.path.charCodeAt(1) <= 122) && 58 === t2.path.charCodeAt(2) ? e2 ? t2.path.substr(1) : t2.path[1].toLowerCase() + t2.path.substr(2) : t2.path, i && (r2 = r2.replace(/\//g, "\\")), r2;
  }
  function b(t2, e2) {
    const r2 = e2 ? y : m;
    let n2 = "", { scheme: i2, authority: o2, path: s2, query: h2, fragment: a2 } = t2;
    if (i2 && (n2 += i2, n2 += ":"), (o2 || "file" === i2) && (n2 += f, n2 += f), o2) {
      let t3 = o2.indexOf("@");
      if (-1 !== t3) {
        const e3 = o2.substr(0, t3);
        o2 = o2.substr(t3 + 1), t3 = e3.lastIndexOf(":"), -1 === t3 ? n2 += r2(e3, false, false) : (n2 += r2(e3.substr(0, t3), false, false), n2 += ":", n2 += r2(e3.substr(t3 + 1), false, true)), n2 += "@";
      }
      o2 = o2.toLowerCase(), t3 = o2.lastIndexOf(":"), -1 === t3 ? n2 += r2(o2, false, true) : (n2 += r2(o2.substr(0, t3), false, true), n2 += o2.substr(t3));
    }
    if (s2) {
      if (s2.length >= 3 && 47 === s2.charCodeAt(0) && 58 === s2.charCodeAt(2)) {
        const t3 = s2.charCodeAt(1);
        t3 >= 65 && t3 <= 90 && (s2 = `/${String.fromCharCode(t3 + 32)}:${s2.substr(3)}`);
      } else if (s2.length >= 2 && 58 === s2.charCodeAt(1)) {
        const t3 = s2.charCodeAt(0);
        t3 >= 65 && t3 <= 90 && (s2 = `${String.fromCharCode(t3 + 32)}:${s2.substr(2)}`);
      }
      n2 += r2(s2, true, false);
    }
    return h2 && (n2 += "?", n2 += r2(h2, false, false)), a2 && (n2 += "#", n2 += e2 ? a2 : m(a2, false, false)), n2;
  }
  function C(t2) {
    try {
      return decodeURIComponent(t2);
    } catch {
      return t2.length > 3 ? t2.substr(0, 3) + C(t2.substr(3)) : t2;
    }
  }
  const A = /(%[0-9A-Za-z][0-9A-Za-z])+/g;
  function w(t2) {
    return t2.match(A) ? t2.replace(A, ((t3) => C(t3))) : t2;
  }
  var x = r(975);
  const P = x.posix || x, _ = "/";
  var I;
  !(function(t2) {
    t2.joinPath = function(t3, ...e2) {
      return t3.with({ path: P.join(t3.path, ...e2) });
    }, t2.resolvePath = function(t3, ...e2) {
      let r2 = t3.path, n2 = false;
      r2[0] !== _ && (r2 = _ + r2, n2 = true);
      let i2 = P.resolve(r2, ...e2);
      return n2 && i2[0] === _ && !t3.authority && (i2 = i2.substring(1)), t3.with({ path: i2 });
    }, t2.dirname = function(t3) {
      if (0 === t3.path.length || t3.path === _) return t3;
      let e2 = P.dirname(t3.path);
      return 1 === e2.length && 46 === e2.charCodeAt(0) && (e2 = ""), t3.with({ path: e2 });
    }, t2.basename = function(t3) {
      return P.basename(t3.path);
    }, t2.extname = function(t3) {
      return P.extname(t3.path);
    };
  })(I || (I = {})), LIB = n;
})();
var { URI, Utils } = LIB;

// src/analysis/node-types.ts
var NODE_TYPES = {
  // Top-level structures
  source_file: "source_file",
  data_step: "data_step",
  proc_step: "proc_step",
  // Macro language
  macro_definition: "macro_definition",
  macro_parameters: "macro_parameters",
  macro_parameter: "macro_parameter",
  macro_parameter_default: "macro_parameter_default",
  macro_let_statement: "macro_let_statement",
  macro_variable_reference: "macro_variable_reference",
  macro_do_block: "macro_do_block",
  macro_global_statement: "macro_global_statement",
  macro_local_statement: "macro_local_statement",
  macro_statement: "macro_statement",
  macro_if_statement: "macro_if_statement",
  macro_expression: "macro_expression",
  macro_function_call: "macro_function_call",
  macro_function_name: "macro_function_name",
  macro_quoting_function: "macro_quoting_function",
  macro_call_statement: "macro_call_statement",
  macro_call_name: "macro_call_name",
  macro_label_statement: "macro_label_statement",
  macro_goto_statement: "macro_goto_statement",
  macro_return_statement: "macro_return_statement",
  macro_abort_statement: "macro_abort_statement",
  macro_symdel_statement: "macro_symdel_statement",
  macro_compound_name: "macro_compound_name",
  macro_text: "macro_text",
  macro_text_token: "macro_text_token",
  macro_quoted_text: "macro_quoted_text",
  macro_quoted_text_token: "macro_quoted_text_token",
  macro_comment: "macro_comment",
  // DATA step
  do_block: "do_block",
  select_statement: "select_statement",
  when_clause: "when_clause",
  otherwise_clause: "otherwise_clause",
  statement: "statement",
  assignment_statement: "assignment_statement",
  call_statement: "call_statement",
  cards_statement: "cards_statement",
  cards4_statement: "cards4_statement",
  if_statement: "if_statement",
  set_statement: "set_statement",
  merge_statement: "merge_statement",
  length_statement: "length_statement",
  format_statement: "format_statement",
  informat_statement: "informat_statement",
  label_statement: "label_statement",
  attrib_statement: "attrib_statement",
  retain_statement: "retain_statement",
  array_statement: "array_statement",
  keep_statement: "keep_statement",
  drop_statement: "drop_statement",
  var_range: "var_range",
  bare_statement: "bare_statement",
  identifier: "identifier",
  expression: "expression",
  function_call: "function_call",
  comparison_operator: "comparison_operator",
  format_specifier: "format_specifier",
  quoted_string: "quoted_string",
  double_quoted_string: "double_quoted_string",
  single_quoted_string: "single_quoted_string",
  number: "number",
  // PROC step
  proc_generic_step: "proc_generic_step",
  proc_body: "proc_body",
  proc_name: "proc_name",
  proc_options: "proc_options",
  proc_option: "proc_option",
  proc_option_key: "proc_option_key",
  proc_option_flag: "proc_option_flag",
  proc_statement: "proc_statement",
  proc_statement_keyword: "proc_statement_keyword",
  proc_select_statement: "proc_select_statement",
  proc_output_statement: "proc_output_statement",
  style_override_block: "style_override_block",
  fcmp_function_block: "fcmp_function_block",
  fcmp_subroutine_block: "fcmp_subroutine_block",
  gtl_define_block: "gtl_define_block",
  gtl_begingraph_block: "gtl_begingraph_block",
  gtl_layout_block: "gtl_layout_block",
  gtl_attrmap_block: "gtl_attrmap_block",
  gtl_container_block: "gtl_container_block",
  gtl_block_keyword: "gtl_block_keyword",
  gtl_end_keyword: "gtl_end_keyword",
  template_define_block: "template_define_block",
  ds2_block: "ds2_block",
  ds2_dcl_statement: "ds2_dcl_statement",
  iml_module_block: "iml_module_block",
  iml_expression: "iml_expression",
  new_expression: "new_expression",
  calculated_expression: "calculated_expression",
  statement_label: "statement_label",
  submit_block: "submit_block",
  embedded_code: "embedded_code",
  report_compute_statement: "report_compute_statement",
  sql_into_clause: "sql_into_clause",
  sql_select_statement: "sql_select_statement",
  sql_create_table: "sql_create_table",
  sql_create_view: "sql_create_view",
  // Per-proc structs were collapsed into the single proc_generic_step /
  // proc_option_key / proc_option_flag rules (aggressive refactor to shrink
  // parser.c STATE_COUNT). The proc name is read from the generic step's
  // 'name' field; option keys/flags are matched by node type + suffix. No
  // per-proc node-type constants remain.
  // Global statements
  global_statement: "global_statement",
  libname_statement: "libname_statement",
  filename_statement: "filename_statement",
  include_statement: "include_statement",
  options_statement: "options_statement",
  title_statement: "title_statement",
  footnote_statement: "footnote_statement",
  goptions_statement: "goptions_statement",
  axis_statement: "axis_statement",
  legend_statement: "legend_statement",
  pattern_statement: "pattern_statement",
  symbol_statement: "symbol_statement",
  note_statement: "note_statement",
  graph_option_key: "graph_option_key",
  ods_statement: "ods_statement",
  ods_destination: "ods_destination",
  ods_option: "ods_option",
  ods_option_key: "ods_option_key",
  x_statement: "x_statement",
  cas_statement: "cas_statement",
  caslib_statement: "caslib_statement",
  signon_statement: "signon_statement",
  signoff_statement: "signoff_statement",
  rsubmit_block: "rsubmit_block",
  misc_global_statement: "misc_global_statement",
  global_statement_keyword: "global_statement_keyword",
  // Comments
  line_comment: "line_comment",
  block_comment: "block_comment",
  // Data references
  data_name: "data_name",
  data_reference: "data_reference",
  data_set_option: "data_set_option",
  data_set_option_key: "data_set_option_key"
};
var DIAGNOSTIC_CODES = {
  // Syntax errors (from tree-sitter ERROR/MISSING nodes)
  SYNTAX_ERROR: "sas.syntax.error",
  MISSING_SEMICOLON: "sas.syntax.missing-semicolon",
  MISSING_RUN: "sas.syntax.missing-run",
  MISSING_QUIT: "sas.syntax.missing-quit",
  MISSING_END: "sas.syntax.missing-end",
  MISSING_MACRO_END: "sas.syntax.missing-mend",
  UNCLOSED_CONSTRUCT: "sas.syntax.unclosed-construct",
  // Semantic warnings (from rule-based linter)
  UNDECLARED_VARIABLE: "sas.semantic.undeclared-variable",
  MISSING_MEND_LABEL: "sas.semantic.missing-mend-label",
  UNUSED_PARAM: "sas.semantic.unused-param",
  UNMATCHED_DO: "sas.semantic.unmatched-do",
  UNMATCHED_END: "sas.semantic.unmatched-end",
  // Phase 2 (2C) — new semantic rules
  UNBALANCED_PROC_RUN: "sas.semantic.unbalanced-proc-run",
  DEPRECATED_SYNTAX: "sas.semantic.deprecated-syntax",
  NAMING_CONVENTION: "sas.semantic.naming-convention",
  UNREACHABLE_AFTER_RUN: "sas.semantic.unreachable-after-run",
  // Phase 3 (per-proc options) — invalid option for the proc it appears in.
  INVALID_PROC_OPTION: "sas.semantic.invalid-proc-option"
};
var SYMBOL_KINDS = {
  MACRO: "macro",
  VARIABLE: "variable",
  PARAMETER: "parameter",
  DATASET: "dataset",
  LIBRARY: "library",
  // Phase 2 additions — cursor-symbol kinds for hover/completion classification.
  // These are not stored in SymbolIndex (only the 5 above are); they classify
  // the token under the cursor for lookup against the catalog data layer.
  PROC: "proc",
  FUNCTION: "function",
  MACRO_FUNCTION: "macro-function",
  KEYWORD: "keyword",
  STATEMENT: "statement",
  FORMAT: "format",
  // A PROC/data-set option keyword (e.g. data=, out=, keep=, where=) classified
  // by its syntactic context (ancestor proc_option/proc_option_key/
  // data_set_option) rather than its text. Distinct from KEYWORD/STATEMENT so
  // the hover renderer can look up option-specific documentation.
  OPTION: "option",
  COLOR: "color",
  DATA_VARIABLE: "data-variable",
  FCMP_FUNCTION: "fcmp-function",
  TEMPLATE: "template",
  FILENAME: "filename",
  IML_MODULE: "iml-module"
};

// src/diagnostics.ts
function deriveErrorMessage(node) {
  if (node.isMissing) {
    const type = node.type;
    if (type === ";") return "Missing semicolon";
    if (type === "run") return "Missing RUN statement";
    if (type === "quit") return "Missing QUIT statement";
    if (type === "end") return "Missing END";
    if (type === "%end") return "Missing %END";
    if (type === "%mend") return "Missing %MEND";
    if (type === "identifier") return "Missing identifier";
    return `Missing ${type}`;
  }
  const rawSource = node.children.find((c) => c.text.trim().length > 0)?.text ?? node.text;
  const collapsed = rawSource.replace(/\s+/g, " ").trim();
  const snippet = collapsed.slice(0, 24);
  if (snippet && !snippet.includes("UNEXPECTED")) {
    return `Syntax error: unexpected '${snippet}'`;
  }
  return "Syntax error: unexpected construct";
}
function deriveDiagnosticCode(node) {
  if (node.isMissing) {
    if (node.type === ";") return DIAGNOSTIC_CODES.MISSING_SEMICOLON;
    if (node.type === "end") return DIAGNOSTIC_CODES.MISSING_END;
    if (node.type === "%end" || node.type === "%mend") return DIAGNOSTIC_CODES.MISSING_MACRO_END;
    if (node.type === "run") return DIAGNOSTIC_CODES.MISSING_RUN;
    if (node.type === "quit") return DIAGNOSTIC_CODES.MISSING_QUIT;
    return DIAGNOSTIC_CODES.UNCLOSED_CONSTRUCT;
  }
  return DIAGNOSTIC_CODES.SYNTAX_ERROR;
}
function collectErrors(rootNode, sourceText) {
  const diagnostics = [];
  function walk(node) {
    if (node.isError) {
      diagnostics.push({
        severity: 1,
        // Error = 1
        range: nodeToRange(node, sourceText),
        message: deriveErrorMessage(node),
        source: "sas",
        code: deriveDiagnosticCode(node)
      });
      return;
    }
    if (node.isMissing) {
      diagnostics.push({
        severity: 1,
        range: nodeToRange(node, sourceText),
        message: deriveErrorMessage(node),
        source: "sas",
        code: deriveDiagnosticCode(node)
      });
      return;
    }
    for (const child of node.children) {
      walk(child);
    }
  }
  walk(rootNode);
  return diagnostics;
}

// src/analysis/ast-helpers.ts
function findNodesByType(rootNode, type) {
  const results = [];
  function walk(node) {
    if (node.type === type) {
      results.push(node);
    }
    for (const child of node.children) {
      walk(child);
    }
  }
  walk(rootNode);
  return results;
}
function walkExcludingNestedMacros(root, visitor) {
  function walk(node) {
    if (node !== root && node.type === NODE_TYPES.macro_definition) {
      return;
    }
    visitor(node);
    for (const child of node.children) {
      walk(child);
    }
  }
  walk(root);
}
var NON_RESOLVING_QUOTE_FUNCS = /* @__PURE__ */ new Set(["%nrstr", "%nrquote", "%nrbquote"]);
function isInsideNonResolvingQuote(node) {
  let cur = node.parent;
  while (cur) {
    if (cur.type === NODE_TYPES.macro_quoting_function) {
      const nameNode = cur.childForFieldName("name");
      const name = (nameNode?.text ?? "").trim().toLowerCase();
      if (NON_RESOLVING_QUOTE_FUNCS.has(name)) {
        return true;
      }
    }
    cur = cur.parent;
  }
  return false;
}
function extractParamNames(paramsNode) {
  if (!paramsNode) return [];
  const names = [];
  for (const child of paramsNode.children) {
    if (child.type === NODE_TYPES.macro_parameter) {
      const nameNode = child.childForFieldName("name");
      if (nameNode) names.push(nameNode.text);
    }
  }
  return names;
}
function findReferencedVars(bodyNodes) {
  const vars = /* @__PURE__ */ new Set();
  for (const root of bodyNodes) {
    if (root.type === NODE_TYPES.macro_definition) continue;
    walkExcludingNestedMacros(root, (node) => {
      if (isInsideNonResolvingQuote(node)) return;
      if (node.type === NODE_TYPES.macro_variable_reference) {
        const trimmed = node.text.trim();
        if (!/^&+[a-zA-Z_]/.test(trimmed)) return;
        const nameNode = node.childForFieldName("name");
        if (nameNode) vars.add(nameNode.text.toLowerCase());
        return;
      }
      if (node.type === NODE_TYPES.double_quoted_string || node.type === NODE_TYPES.macro_text_token || node.type === NODE_TYPES.macro_quoted_text_token || node.type === NODE_TYPES.x_statement) {
        const re = /&+([a-zA-Z_][a-zA-Z0-9_]*)/g;
        let m;
        while ((m = re.exec(node.text)) !== null) {
          vars.add(m[1].toLowerCase());
        }
      }
    });
  }
  return vars;
}
function findNodeAtPosition(rootNode, row, column) {
  let node = rootNode;
  while (node) {
    const startRow = node.startPosition.row;
    const startCol = node.startPosition.column;
    const endRow = node.endPosition.row;
    const endCol = node.endPosition.column;
    if (row < startRow || row > endRow) return null;
    if (row === startRow && column < startCol) return null;
    if (row === endRow && column > endCol) return null;
    let nextChild = null;
    for (const child of node.children) {
      const childStartRow = child.startPosition.row;
      const childStartCol = child.startPosition.column;
      const childEndRow = child.endPosition.row;
      const childEndCol = child.endPosition.column;
      if (row < childStartRow || row > childEndRow) continue;
      if (row === childStartRow && column < childStartCol) continue;
      if (row === childEndRow && column >= childEndCol) continue;
      nextChild = child;
      break;
    }
    if (!nextChild) {
      for (const child of node.children) {
        const childStartRow = child.startPosition.row;
        const childStartCol = child.startPosition.column;
        const childEndRow = child.endPosition.row;
        const childEndCol = child.endPosition.column;
        if (childStartRow === childEndRow && childStartCol === childEndCol) continue;
        if (row === childEndRow && column === childEndCol && /[a-zA-Z0-9_%&]/.test(child.text)) {
          nextChild = child;
          break;
        }
      }
    }
    if (!nextChild) return node;
    node = nextChild;
  }
  return null;
}
function getAncestorsAtPosition(rootNode, row, column) {
  const deepest = findNodeAtPosition(rootNode, row, column);
  if (!deepest) return [];
  const chain = [deepest];
  let current = deepest.parent;
  while (current) {
    chain.push(current);
    current = current.parent;
  }
  return chain;
}
var STEP_CONTAINER_TYPES = /* @__PURE__ */ new Set([
  NODE_TYPES.data_step,
  NODE_TYPES.proc_generic_step,
  NODE_TYPES.proc_step,
  NODE_TYPES.macro_definition,
  NODE_TYPES.rsubmit_block
]);
function isClosedStepContainer(node) {
  if (node.type === NODE_TYPES.data_step) {
    return node.children.some((c) => !c.isNamed && c.type === "run");
  }
  if (node.type === NODE_TYPES.proc_generic_step) {
    return node.children.some((c) => !c.isNamed && (c.type === "run" || c.type === "quit"));
  }
  if (node.type === NODE_TYPES.proc_step) {
    const inner = node.children.find((c) => c.type === NODE_TYPES.proc_generic_step);
    return inner ? isClosedStepContainer(inner) : false;
  }
  if (node.type === NODE_TYPES.macro_definition) {
    return node.children.some((c) => !c.isNamed && c.type === "%mend");
  }
  if (node.type === NODE_TYPES.rsubmit_block) {
    return node.children.some((c) => !c.isNamed && c.type === "endrsubmit");
  }
  return false;
}
function getAncestorsForCompletion(rootNode, row, column, docText) {
  const direct = getAncestorsAtPosition(rootNode, row, column);
  if (direct.length > 0 && direct[0].type !== NODE_TYPES.source_file && !direct[0].isMissing) {
    return direct;
  }
  const lines = docText.split(/\r?\n/);
  if (row < 0 || row >= lines.length) return direct;
  let probeRow = row;
  let probeCol = Math.min(column, lines[row].length) - 1;
  while (probeRow >= 0) {
    const line = lines[probeRow] ?? "";
    while (probeCol >= 0 && /\s/.test(line[probeCol])) {
      probeCol--;
    }
    if (probeCol >= 0) break;
    probeRow--;
    if (probeRow >= 0) {
      probeCol = (lines[probeRow] ?? "").length - 1;
    }
  }
  if (probeRow < 0 || probeCol < 0) return direct;
  const recovered = getAncestorsAtPosition(rootNode, probeRow, probeCol);
  if (recovered.length === 0) return direct;
  if (recovered.some((n) => n.type === "run_statement" || n.type === "quit_statement")) {
    const outerIdx = recovered.findIndex(
      (n) => (n.type === NODE_TYPES.macro_definition || n.type === NODE_TYPES.rsubmit_block) && !isClosedStepContainer(n)
    );
    return outerIdx >= 0 ? recovered.slice(outerIdx) : [rootNode];
  }
  for (let i = 0; i < recovered.length; i++) {
    const n = recovered[i];
    if (STEP_CONTAINER_TYPES.has(n.type) && isClosedStepContainer(n)) {
      const outerIdx = recovered.findIndex(
        (anc, idx) => idx > i && (anc.type === NODE_TYPES.macro_definition || anc.type === NODE_TYPES.rsubmit_block) && !isClosedStepContainer(anc)
      );
      return outerIdx >= 0 ? recovered.slice(outerIdx) : [rootNode];
    }
  }
  return recovered;
}

// src/data/proc-options.generated.json
var proc_options_generated_default = {
  generatedFrom: "pubsdata/Procedures/en + procedures-overlay.json",
  union: [
    "_data_",
    "_last_",
    "_method",
    "_null_",
    "_postoptplan",
    "_tree",
    "a",
    "aalen",
    "ab",
    "abapfm",
    "abapprog",
    "absconv",
    "absent",
    "absfconv",
    "absftol",
    "absgconv",
    "absgtol",
    "absobjgap",
    "absolute",
    "absoluteobjectivegap",
    "abspconv",
    "absptol",
    "abstol",
    "absxconv",
    "absxtol",
    "accdata",
    "accel",
    "accepttol",
    "aclag",
    "across",
    "actdata",
    "activity",
    "adaptivefdr",
    "adaptivehochberg",
    "adaptiveholm",
    "add",
    "addact",
    "addallact",
    "additive",
    "addresscityvar",
    "addresscountryvar",
    "addressplus4var",
    "addressstatevar",
    "addressvar",
    "addresszipvar",
    "addtrees",
    "adj_matrix",
    "adjacent",
    "adjmean",
    "adjsev",
    "adjust",
    "adjustedseverity",
    "adjustfactor",
    "adp",
    "adprefix",
    "afdr",
    "after",
    "aggdata",
    "aggregate",
    "ahoc",
    "aholm",
    "aip",
    "aiprefix",
    "alg",
    "algorithm",
    "algorithm2",
    "align",
    "all",
    "allcuts",
    "allgeo",
    "allobs",
    "allsolns",
    "allstats",
    "alltypes",
    "allvars",
    "allways",
    "alp",
    "alpha",
    "alphaecv",
    "alphalev",
    "alphaleverage",
    "alphamarginallev",
    "alphamarginalleverage",
    "alphamarginalout",
    "alphamarginaloutlier",
    "alphamarglev",
    "alphamargout",
    "alphaout",
    "alphaoutlier",
    "alphaqt",
    "alpharms",
    "alt",
    "alter",
    "alternate",
    "altref",
    "altw",
    "am",
    "amount",
    "amountpct",
    "anno",
    "anno2",
    "annotate",
    "annotate2",
    "anova",
    "anovaf",
    "ansimode",
    "antecedentlist",
    "aov",
    "apct",
    "app",
    "append",
    "appendver",
    "applyroworder",
    "approx",
    "approximation",
    "approximations",
    "apr",
    "aprefix",
    "arcdata",
    "arcout",
    "armax",
    "asc",
    "ascii",
    "ashost",
    "asing",
    "asingular",
    "asis",
    "aspect",
    "assignmissing",
    "asycorr",
    "asycov",
    "atet",
    "atrisk",
    "att",
    "attributevar",
    "aug",
    "augment",
    "auth_any",
    "auth_basic",
    "auth_negotiate",
    "auth_none",
    "authdomain",
    "authscope",
    "autocommit",
    "autocorlag",
    "autoscale",
    "auxdata",
    "average",
    "awsconfig",
    "awscredentials",
    "axis",
    "b",
    "back",
    "backcolor",
    "balance",
    "bandmax",
    "bandmaxtime",
    "bandmin",
    "bandmintime",
    "base",
    "basefit",
    "basefunc",
    "baseline",
    "basename",
    "basepath",
    "basetype",
    "basis",
    "batchsize",
    "bcorr",
    "bcov",
    "beginrangevar",
    "ben",
    "benchaccumulation",
    "benchcons",
    "benchdata",
    "benchdiff",
    "benzecri",
    "best",
    "bestmodel",
    "beta",
    "betaboundary",
    "betaoverlap",
    "between",
    "bfd",
    "bias",
    "biasadj",
    "biascorrection",
    "biaskur",
    "binary",
    "binaryjoint",
    "binmethod",
    "binmissing",
    "bins",
    "bins_meta",
    "blank",
    "blankline",
    "block",
    "blocksize",
    "blup",
    "bmdp",
    "bon",
    "bonferroni",
    "boot",
    "bootstrap",
    "border",
    "boundary",
    "boundaryadj",
    "boundarykey",
    "boundaryscale",
    "box",
    "breakpeaks",
    "brief",
    "briefsummary",
    "browse",
    "bscale",
    "bsscp",
    "btwng",
    "btwnt",
    "btype",
    "bucket",
    "bufno",
    "bufsize",
    "byline",
    "bypageno",
    "byvar",
    "c",
    "cacheimages",
    "cachein",
    "cachemax",
    "cacheout",
    "cachetol",
    "caledata",
    "calendar",
    "can",
    "cancorr",
    "canonical",
    "canprefix",
    "capline",
    "caption",
    "casc",
    "cascade",
    "casecontrol",
    "casfmtlib",
    "caslib",
    "cat",
    "catalog",
    "catbins",
    "cb",
    "cbest",
    "cc",
    "ccc",
    "cco",
    "cconverge",
    "cd",
    "cdec",
    "cdf",
    "cdigits",
    "cdp",
    "cdprefix",
    "ce",
    "cec",
    "cel",
    "cellchi2",
    "censcale",
    "center",
    "centiles",
    "centimeters",
    "centroid",
    "centroids",
    "certsize",
    "cf",
    "cfactor",
    "cframe",
    "cha",
    "change",
    "charspacetype",
    "chartype",
    "checkindices",
    "chicorr",
    "chicorrect",
    "child",
    "chol",
    "cholesky",
    "ci",
    "cialpha",
    "cibasic",
    "cifvar",
    "cil",
    "cilprefix",
    "cinfo",
    "cip",
    "cipctldf",
    "cipctlnormal",
    "ciprefix",
    "ciprobex",
    "ciquantdf",
    "ciquantnormal",
    "circuit",
    "citype",
    "ciu",
    "ciuprefix",
    "ck",
    "cl",
    "classdata",
    "classout",
    "classparam",
    "classpath",
    "classpaths",
    "clb",
    "clear_cache",
    "clear_conn_cache",
    "clear_cookies",
    "clearsasuser",
    "cli",
    "client",
    "clink",
    "clm",
    "clmethod",
    "clone",
    "closefit",
    "clsum",
    "cluster",
    "cluster_blanks",
    "clustercovout",
    "clusterlabel",
    "clusters",
    "clusters_only",
    "clustersplit",
    "clustersumout",
    "cm",
    "cmap",
    "cml",
    "cmlprefix",
    "cmuprefix",
    "cntl",
    "cntlin",
    "cntllev",
    "cntlout",
    "cochran",
    "code_file",
    "codelen",
    "coding",
    "coe",
    "coef",
    "coefficients",
    "col",
    "collapse",
    "collin",
    "colstatistics",
    "column",
    "command",
    "commitmethod",
    "common",
    "comp",
    "compact",
    "compare",
    "comparereg1",
    "comparereg2",
    "compareto",
    "compinfo",
    "completecols",
    "completerows",
    "completetypes",
    "componentinfo",
    "compound",
    "compress",
    "computehist",
    "computequantile",
    "computestats",
    "con",
    "concept",
    "cond",
    "condata",
    "condition",
    "condpower",
    "conf",
    "confband",
    "config",
    "conflictsearch",
    "conftype",
    "conout",
    "conover",
    "consequentlist",
    "constdatetime",
    "constraint",
    "contam",
    "contamination",
    "contents",
    "context",
    "conv",
    "converge",
    "convergeobj",
    "convergeparm",
    "convf",
    "convg",
    "convh",
    "coo",
    "coordinates",
    "copies",
    "cor",
    "core",
    "corr",
    "corrb",
    "correct",
    "correlation",
    "correlations",
    "correlationtype",
    "corrout",
    "corrupted",
    "countstore",
    "cov",
    "cov3out",
    "covar",
    "covariance",
    "covb",
    "covbest",
    "covdiffps",
    "cover",
    "covest",
    "covi",
    "covm",
    "covout",
    "covs",
    "covsandwich",
    "covsing",
    "covstruct",
    "covtest",
    "cp",
    "cpc",
    "cpma",
    "cpr",
    "cprefix",
    "cqc",
    "cr",
    "create",
    "create_id_",
    "credentialsprofile",
    "crit",
    "criteria",
    "criterion",
    "critmin",
    "cro",
    "cross",
    "crosslist",
    "crosslisterr",
    "crossover",
    "crossplots",
    "crossvalidate",
    "cs",
    "csp",
    "cspace",
    "css",
    "csscp",
    "cssp",
    "csymbolc",
    "csymbold",
    "csymbole",
    "ct",
    "ctext",
    "cube",
    "cutclique",
    "cutflowcover",
    "cutflowpath",
    "cutgomory",
    "cutgub",
    "cutimplied",
    "cutknapsack",
    "cutlap",
    "cutmilifted",
    "cutmir",
    "cutmulticommodity",
    "cutoff",
    "cuts",
    "cutsfactor",
    "cutstrategy",
    "cutzerohalf",
    "cv",
    "cv2",
    "cvcc",
    "cvcostcomplexity",
    "cvmethod",
    "cvmodelfit",
    "cvout",
    "cvsum",
    "cvtest",
    "cwidth",
    "cycleattrs",
    "cycles",
    "d",
    "dampstep",
    "danish",
    "dap",
    "dapproximations",
    "dasilva",
    "data",
    "data_adj_matrix",
    "data_links",
    "data_matrix",
    "data_nodes",
    "data_nodes_sub",
    "datacolors",
    "datacontrastcolors",
    "datafile",
    "datalinepatterns",
    "datasymbols",
    "datasys",
    "date",
    "datecopy",
    "dateline",
    "datevar",
    "dattrmap",
    "daylength",
    "daystart",
    "db2",
    "db3",
    "db4",
    "db5",
    "dbcslang",
    "dblang",
    "dbms",
    "dbname",
    "dbpwd",
    "dbtype",
    "dbuser",
    "dd",
    "ddfmethod",
    "ddname",
    "de",
    "debug",
    "debugoff",
    "debugon",
    "dec",
    "deciles",
    "decimals",
    "decomp",
    "def",
    "define",
    "deg",
    "degrees",
    "delayevent",
    "delayinput",
    "delete",
    "deletewf",
    "delim",
    "delimiter",
    "dem",
    "demanddata",
    "demandmodel",
    "demphas",
    "density",
    "dep",
    "dependent",
    "dependentfdr",
    "des",
    "desc",
    "descend",
    "descending",
    "descendtypes",
    "description",
    "design",
    "destination",
    "det",
    "detail",
    "details",
    "deterministic",
    "dettol",
    "dev",
    "deviation",
    "devloc",
    "devmap",
    "df",
    "dfbw",
    "dfdr",
    "dfe",
    "dfr",
    "dfred",
    "dfreduce",
    "diag",
    "diagnosticoptions",
    "diagnostics",
    "diagoptions",
    "diagopts",
    "diahes",
    "dic",
    "dictdiag",
    "dim",
    "dimens",
    "dimension",
    "dimmax",
    "din",
    "dir",
    "direct",
    "direction",
    "directory",
    "dis",
    "disaggdata",
    "disaggregation",
    "disconnect",
    "disconnected",
    "discrete",
    "disdata",
    "display",
    "displaypattern",
    "dissimilar",
    "dist",
    "distance",
    "distancenom",
    "distinctcountlimit",
    "distr",
    "distributed",
    "distribution",
    "dk",
    "dldmgaction",
    "dm",
    "dmdbcat",
    "dmm",
    "dmmethod",
    "dmv",
    "doanno",
    "doannotate",
    "doc",
    "docid",
    "docinfo",
    "dock",
    "doctype",
    "document",
    "documentid",
    "documentidtype",
    "documentlinks",
    "documenttable",
    "documenttypes",
    "dom",
    "domain",
    "double",
    "dout",
    "down",
    "downpayment",
    "downpaypct",
    "dp",
    "dpct",
    "dpr",
    "dquote",
    "dr",
    "dre",
    "dreplace",
    "drift",
    "drop",
    "dropconcepts",
    "droplast",
    "dropmapvars",
    "dropv",
    "dropvars",
    "ds",
    "dscf",
    "dual",
    "dualin",
    "dualitygap",
    "dualize",
    "dualout",
    "dualtol",
    "dum",
    "dummy",
    "duplicate",
    "dupok",
    "dupout",
    "dw",
    "dwprob",
    "e1",
    "e2",
    "e3",
    "e4",
    "e5",
    "early",
    "earlystop",
    "east",
    "eastlong",
    "ebcdic",
    "ebopt",
    "ebssfrac",
    "ebsstol",
    "ebsteps",
    "ebsubsteps",
    "ebtol",
    "ebzstart",
    "echo",
    "ecorr",
    "ecov",
    "eder",
    "edf",
    "edfalpha",
    "eet",
    "effect",
    "effpart",
    "eigenthreshold",
    "eigenval",
    "eigenvec",
    "eigenvectors",
    "eigthresh",
    "emphasis",
    "empirical",
    "empiricalcdf",
    "encodeitem",
    "encoding",
    "encodinginfo",
    "encrypt",
    "encryptkey",
    "endrangevar",
    "endsubmit",
    "entities",
    "entitytypes",
    "entrypct",
    "entrytype",
    "env",
    "eps",
    "epsilon",
    "equals",
    "errhandle",
    "error",
    "errorcontrol",
    "errorlimit",
    "errorstop",
    "errortrace",
    "errspend",
    "errspendmin",
    "est",
    "estdata",
    "esteps",
    "estprint",
    "et",
    "etype",
    "ev",
    "event",
    "eventby",
    "eventprop",
    "exact",
    "exactonly",
    "exactoptions",
    "exceptions",
    "exclnpwgt",
    "exclnpwgts",
    "exclude",
    "exclusion",
    "exclusionregresslimit",
    "exclusive",
    "exec",
    "exhaustive",
    "exitcode",
    "exp",
    "expand",
    "expect_100_continue",
    "expected",
    "exphessian",
    "export",
    "extendformat",
    "extendobscounter",
    "extendpath",
    "extendsn",
    "extendvar",
    "extrapolate",
    "f",
    "fa",
    "factor",
    "fameprint",
    "fbdate",
    "fc",
    "fconv",
    "fconv2",
    "fd",
    "fdcode",
    "fdh",
    "fdhes",
    "fdhessian",
    "fdigits",
    "fdr",
    "fdrboot",
    "fdrperm",
    "feastol",
    "feedback",
    "fh",
    "fic",
    "file",
    "fileclose",
    "fileref",
    "filetype",
    "fill",
    "fillchar",
    "filled",
    "filter_subgraph",
    "filterinnerops",
    "filterouterops",
    "filters",
    "fiml",
    "findall",
    "findallsolns",
    "finishbefore",
    "finnish",
    "first",
    "firstgen",
    "firstobs",
    "fisher",
    "fisher_c",
    "fit",
    "fitdetails",
    "fixedmu",
    "fixfinish",
    "fixinducingpoints",
    "fixone",
    "fixonetime",
    "fixtwo",
    "flag",
    "flow",
    "fmtchar",
    "fmtcharacter",
    "fmtdatetime",
    "fmtdt",
    "fmtlen",
    "fmtlib",
    "fmtlibxml",
    "fmtnum",
    "fmtnumeric",
    "fn1",
    "followlinks",
    "followloc",
    "font",
    "footnote",
    "for",
    "force",
    "forcealpha",
    "forcechar",
    "forceconstraint",
    "forcefd",
    "forceholdout",
    "forcepresolve",
    "forecastinterval",
    "foreign",
    "format",
    "formchar",
    "formula",
    "fp",
    "fraction",
    "frame",
    "fre",
    "freq",
    "freqout",
    "frequencies",
    "frequency",
    "from",
    "fs",
    "fsize",
    "ftext",
    "ftol",
    "ftol2",
    "fuller",
    "fullscreen",
    "fullstatus",
    "function",
    "fuzz",
    "fuzzycompare",
    "fw",
    "fwls",
    "g4",
    "gamma",
    "gateway_host",
    "gateway_service",
    "gce",
    "gcenm",
    "gconv",
    "gconv2",
    "gconverge",
    "gen",
    "generatefact",
    "generation",
    "genmax",
    "gennum",
    "genpath",
    "geomean",
    "getcascmplib",
    "getcascmpopt",
    "getcmplib",
    "getcmpopt",
    "getsort",
    "gfunc",
    "gfunction",
    "globalselection",
    "gme",
    "gmed",
    "gmenm",
    "gmstderr",
    "gneg",
    "gout",
    "gpos",
    "gradient",
    "grand_label",
    "grandtot_label",
    "grandtotal_label",
    "graph",
    "graph_direction",
    "graph_internal_format",
    "graphics",
    "graphout",
    "graphtable",
    "graphtype",
    "gre",
    "greenacre",
    "gridclasssize",
    "gridcopy",
    "gridsize",
    "group",
    "groupedchannels",
    "groupid",
    "grouping",
    "groups",
    "gtol",
    "gtol2",
    "gtot_label",
    "gtotal_label",
    "gwhost",
    "gwserv",
    "h",
    "h0",
    "ha",
    "hadooppwd",
    "hadoopuser",
    "hashfunction",
    "haxis",
    "hc",
    "header",
    "headerin",
    "headerout",
    "headerout_overwrite",
    "heading",
    "height",
    "help",
    "hescal",
    "hess",
    "hessalg",
    "hessian",
    "heuristics",
    "hex",
    "hexvalue",
    "hey",
    "heywood",
    "hi",
    "hide",
    "hierarchy",
    "his",
    "hist",
    "history",
    "hitprob",
    "hitprobability",
    "hive_server",
    "hive_uri",
    "hkp",
    "hkpower",
    "hl",
    "hm",
    "hoc",
    "hochberg",
    "hoeffding",
    "holdout",
    "holdoutpct",
    "holidata",
    "holiday",
    "holm",
    "hom",
    "hommel",
    "hor",
    "hordisplay",
    "horizon",
    "horizontal",
    "host",
    "hougaard",
    "hp",
    "hpages",
    "hpercent",
    "hprob",
    "hs",
    "hsymbol",
    "ht",
    "htext",
    "hybrid",
    "iap",
    "iapproximations",
    "ic",
    "id",
    "idmin",
    "idout",
    "idxname",
    "idxwhere",
    "ie3_reverse",
    "ieee_reverse",
    "if",
    "iframe",
    "ignorechoose",
    "ignorecov",
    "ignoremissf",
    "ignoreparmcovariance",
    "igout",
    "iis",
    "im",
    "imagemap",
    "imagesize",
    "imagestyle",
    "imap",
    "import",
    "impute",
    "imputenom",
    "in",
    "inav",
    "inbagfraction",
    "inbagn",
    "inbasefit",
    "inc",
    "incas",
    "incaslib",
    "include",
    "include_selflink",
    "includeborder",
    "includeselflink",
    "incomplete",
    "ind",
    "indbom",
    "indd",
    "indeptest",
    "index",
    "indexoffset",
    "individual",
    "indl",
    "inest",
    "inevent",
    "inf",
    "inference",
    "infile",
    "info",
    "infocrit",
    "inhess",
    "inhessian",
    "ini",
    "init",
    "initglm",
    "initial",
    "initialize",
    "initialonly",
    "initialpct",
    "inititer",
    "initmiss",
    "initonly",
    "initpct",
    "initsample",
    "inittau",
    "initvar",
    "inlib",
    "inmodel",
    "inobj",
    "inobs",
    "inparse",
    "input",
    "inputindexmap",
    "inputkey",
    "inputmissingpct",
    "inpvalues",
    "inram",
    "inscalar",
    "inselectname",
    "insideonly",
    "instance",
    "instat",
    "instep",
    "instore",
    "int",
    "interactionimp",
    "interim",
    "intermediate",
    "internal_format",
    "interval",
    "intervalbins",
    "intervalname",
    "intervals",
    "intfuzz",
    "intper",
    "inttol",
    "intype",
    "invalidlogl",
    "invar",
    "inventorydata",
    "inversecl",
    "inweight",
    "inwgt",
    "inwgtinv",
    "ioutype",
    "ipassthru",
    "ire",
    "ireplace",
    "irls",
    "isfileutf8",
    "isolation",
    "it3sls",
    "itdetails",
    "itemfit",
    "items",
    "itemstat",
    "iter",
    "iterationreport",
    "ithist",
    "ithistory",
    "itprint",
    "itselect",
    "itsur",
    "jc",
    "jobtracker",
    "join",
    "joinchar",
    "jointllike",
    "jointmodel",
    "jreoptions",
    "jtprobs",
    "k",
    "kappa",
    "keep",
    "keeplen",
    "keepmapvars",
    "keepnodupkey",
    "kendall",
    "kern",
    "kerndata",
    "kernel",
    "key",
    "keyid",
    "keymap",
    "keys",
    "keysonly",
    "kill",
    "klag",
    "klotz",
    "kmv",
    "kprop",
    "ks",
    "ku",
    "kurt",
    "kurtosis",
    "l",
    "l1",
    "l2",
    "labdata",
    "label",
    "labeldata",
    "labelswitch",
    "labmaxint",
    "lackfit",
    "lagmax",
    "lambda",
    "lambdaweight",
    "lang",
    "language",
    "lasso",
    "lassorho",
    "lassosteps",
    "lassotol",
    "lastgen",
    "latlon",
    "latlong",
    "latmax",
    "latmin",
    "lb",
    "lc",
    "lcd",
    "lcdeact",
    "lce",
    "lceps",
    "lcepsilon",
    "lclm",
    "lclsum",
    "lcs",
    "lcsing",
    "lcsingular",
    "lead",
    "leafchar",
    "leaffraction",
    "leafsigmak",
    "leafsize",
    "learningrate",
    "learnstep",
    "least",
    "legend",
    "let",
    "lev",
    "level",
    "levels",
    "leverage",
    "levthresh1",
    "levthresh2",
    "lf",
    "lframe",
    "lg",
    "lib",
    "libnames",
    "library",
    "libref",
    "libs",
    "life",
    "lift",
    "like",
    "lil",
    "lilprefix",
    "limits",
    "liml",
    "lincon",
    "lineprinter",
    "lines",
    "linesearch",
    "link",
    "linka",
    "linkb",
    "linkc",
    "links",
    "linksquery",
    "liptak",
    "lis",
    "list",
    "listall",
    "listbase",
    "listbaseobs",
    "listbasevar",
    "listcode",
    "listcomp",
    "listcompare",
    "listcompareobs",
    "listcomparevar",
    "listcomparevars",
    "listcompobs",
    "listcompvar",
    "listdep",
    "listder",
    "listeq",
    "listequal",
    "listequalvar",
    "listeqvar",
    "listerr",
    "listfuncs",
    "listgroups",
    "listhelp",
    "listinsertappend",
    "listmeth",
    "listobs",
    "listoptsave",
    "listprog",
    "listreg",
    "listrestrict",
    "listsource",
    "listuser",
    "listvar",
    "liu",
    "liuprefix",
    "lmi",
    "lml",
    "lmlprefix",
    "lmu",
    "lmuprefix",
    "load",
    "loadings",
    "local",
    "locale",
    "location",
    "loccount",
    "lockzero",
    "log",
    "log10",
    "logcontrol",
    "logfreq",
    "logfreqtime",
    "logfrequencytime",
    "logicalexpr",
    "loglevel",
    "loglikenull",
    "lognote",
    "lognumberformat",
    "logpost",
    "loh",
    "long",
    "longmax",
    "longmin",
    "lookup",
    "lookupcity",
    "lookupcityvar",
    "lookupcountryvar",
    "lookupkeyvar",
    "lookuplatvar",
    "lookuplongvar",
    "lookupplus4var",
    "lookupstatevar",
    "lookupstreet",
    "lookuptable",
    "lookupvar",
    "lookupxvar",
    "lookupyvar",
    "lookupzipvar",
    "loops",
    "lp",
    "lpi",
    "lpr",
    "lprefix",
    "lrecl",
    "lsp",
    "lsprecision",
    "lstyle",
    "lstyleb",
    "lstylec",
    "lsu",
    "lthick",
    "lthickb",
    "lwidth",
    "lwidthb",
    "m",
    "m0",
    "mac",
    "macro",
    "mahalanobis",
    "manova",
    "map",
    "mapcs",
    "mapdata",
    "mapping",
    "maprespdata",
    "markov",
    "matchcode",
    "matchtype",
    "matrix",
    "matrixl",
    "max",
    "maxbranch",
    "maxbsktsz",
    "maxc",
    "maxcandidates",
    "maxcands",
    "maxclprint",
    "maxclusters",
    "maxcount",
    "maxcountdraw",
    "maxcv",
    "maxdec",
    "maxdepth",
    "maxeigen",
    "maxerror",
    "maxerrors",
    "maxeval",
    "maxfu",
    "maxfunc",
    "maxgap",
    "maxgen",
    "maxh",
    "maxheight",
    "maximize",
    "maximum",
    "maxindexprint",
    "maxinfo",
    "maxiprint",
    "maxit",
    "maxiter",
    "maxiters",
    "maxlablen",
    "maxlag",
    "maxlen",
    "maxlength",
    "maxlevel",
    "maxlevels",
    "maxlist",
    "maxlmmupdate",
    "maxmacro",
    "maxmember",
    "maxmembers",
    "maxmessages",
    "maxmit",
    "maxmiter",
    "maxnodes",
    "maxobs",
    "maxopt",
    "maxoptbatch",
    "maxoutputsequences",
    "maxoutseq",
    "maxparents",
    "maxprec",
    "maxprint",
    "maxredirects",
    "maxresponselevels",
    "maxsearch",
    "maxselen",
    "maxsentences",
    "maxsize",
    "maxsolns",
    "maxsols",
    "maxstep",
    "maxsteps",
    "maxsubit",
    "maxsubiter",
    "maxsubvalueprint",
    "maxsv",
    "maxsvprint",
    "maxtime",
    "maxtrees",
    "maxtriesin",
    "maxtriesout",
    "maxtune",
    "maxwait",
    "maxwidth",
    "mca",
    "mchist",
    "mchistory",
    "mconv",
    "mconverge",
    "mcriterion",
    "mdlinfoin",
    "mdlinfoout",
    "mdp",
    "mdpref",
    "mea",
    "mean",
    "means",
    "meanstr",
    "mec",
    "med",
    "median",
    "melo",
    "membership",
    "memoryuse",
    "memsize",
    "memtype",
    "meridian",
    "message",
    "met",
    "meth",
    "method",
    "metric",
    "mg",
    "mialpha",
    "min",
    "minbsktsz",
    "minc",
    "mincatsize",
    "mincluster",
    "minclusters",
    "mincrit",
    "mincv",
    "mineigen",
    "mingap",
    "minh",
    "minheight",
    "minic",
    "minimal",
    "minimum",
    "mininertia",
    "minit",
    "miniter",
    "minlag",
    "minleafsize",
    "minmax",
    "minmaxiter",
    "minobs",
    "minsize",
    "minsupports",
    "mintune",
    "minuseinsearch",
    "minvariance",
    "miss",
    "misscheck",
    "missing",
    "missingbinstats",
    "missingevalnonevent",
    "missingint",
    "missingnom",
    "missingvarsok",
    "missprint",
    "mmeq",
    "mmeqsol",
    "mneg",
    "mod",
    "mode",
    "model",
    "modeler",
    "modelout",
    "modelrep",
    "modelrepository",
    "models",
    "modes",
    "modification",
    "modify",
    "momentreps",
    "mon",
    "monitor",
    "monotone",
    "mood",
    "move",
    "mpairs",
    "mpc",
    "mpos",
    "mpsdata",
    "mqc",
    "mrc",
    "mre",
    "mredundancy",
    "mreps",
    "msa",
    "msglevel",
    "msglimit",
    "msgorder",
    "mshost",
    "msing",
    "msingular",
    "mstat",
    "mt",
    "mtype",
    "mu",
    "mu0",
    "mult",
    "multilinks",
    "multipass",
    "multiplegroup",
    "multivariate",
    "mwidth",
    "n",
    "n1",
    "n2",
    "n3",
    "n4",
    "n5",
    "nabsfconv",
    "nacts",
    "nadj",
    "name",
    "named",
    "namelen",
    "namenode",
    "narrow",
    "national",
    "nb",
    "nbi",
    "nbin",
    "nbins",
    "nbyobs",
    "nc",
    "nca",
    "ncan",
    "ncl",
    "ncluster",
    "nclusters",
    "ncomp",
    "ncompmax",
    "ncuts",
    "nd",
    "ndec",
    "ndigits",
    "ndimensions",
    "ndistchains",
    "ndonors",
    "ndraw",
    "nedit",
    "negative",
    "neighbor",
    "nelson",
    "nesting",
    "networkcnt",
    "new",
    "newvarnames",
    "nextrobs",
    "nextrval",
    "nfac",
    "nfact",
    "nfactor",
    "nfactors",
    "nfis_range",
    "nglobal",
    "nimpute",
    "ninducingpoints",
    "ninterval",
    "nit",
    "nlevels",
    "nlhs_range",
    "nlincon",
    "nlinmeasures",
    "nlocal",
    "nloptions",
    "nls",
    "nmarkers",
    "nmax",
    "nmc",
    "nmcdist",
    "nmin",
    "nmiss",
    "nnodes",
    "no4kleaprule",
    "no_cluster_blanks",
    "no_conn_cache",
    "no_cookies",
    "noabsscmt",
    "noaccel",
    "noad",
    "noadjdf",
    "noadscale",
    "noalias",
    "noanno",
    "noannotate",
    "noasis",
    "noautocommit",
    "noautolegend",
    "nobfd",
    "noborder",
    "nobound",
    "nobs",
    "nobsdetail",
    "nobuild",
    "nobyline",
    "nobyplot",
    "nobyvar",
    "noc",
    "nocc",
    "nocenter",
    "nocheck",
    "nocity",
    "noclassify",
    "noclean",
    "noclone",
    "noclprint",
    "nocluster_blanks",
    "nocode",
    "nocolumn",
    "nocomp",
    "nocompletecols",
    "nocompleterows",
    "nocompress",
    "noconstdatetime",
    "nocorr",
    "nocov",
    "nocp",
    "nocvstdize",
    "nocycleattrs",
    "nodate",
    "nodateline",
    "nodecycle",
    "nodedata",
    "nodeg",
    "nodelimiter",
    "nodeout",
    "nodes",
    "nodes_sub",
    "nodesel",
    "nodesize",
    "nodesquery",
    "nodessubset",
    "nodetails",
    "nodi",
    "nodiag",
    "nodiagnose",
    "nodictdiag",
    "nodisplay",
    "nodouble",
    "nods",
    "nodup",
    "nodupkey",
    "noedit",
    "noeffect",
    "noeigen",
    "noequals",
    "noerrorstop",
    "noest",
    "noexec",
    "noexecute",
    "noexpand",
    "nofeedback",
    "nofit",
    "noflow",
    "nofmtchar",
    "nofmtcharacter",
    "nofmtdatetime",
    "nofmtdt",
    "nofmtnum",
    "nofmtnumeric",
    "nofollowloc",
    "nofs",
    "nohalve",
    "noheader",
    "nohex",
    "nohost",
    "noi",
    "noid",
    "noinclude",
    "noindextype",
    "noinestopts",
    "noinfo",
    "noinitglm",
    "noinitvar",
    "noint",
    "noipassthru",
    "noise",
    "noitprint",
    "nokeymap",
    "nokeys",
    "nolabel",
    "noleft",
    "nolegend",
    "nolg",
    "nolist",
    "nolog",
    "nologdist",
    "nolognumberformat",
    "nom",
    "nomcar",
    "nomean",
    "nomeanstr",
    "nomerge",
    "nomiss",
    "nomiss1",
    "nomiss2",
    "nomissbase",
    "nomisscheck",
    "nomisscomp",
    "nomisscompare",
    "nomissing",
    "nomod",
    "nomsearch",
    "nonnegative",
    "nonobs",
    "nonorm",
    "nonormalize",
    "nonsymcl",
    "nonumber",
    "noobs",
    "noopaque",
    "noorderspec",
    "nooutall",
    "nop",
    "nopagenum",
    "nopagenumber",
    "noparmin",
    "noparmname",
    "nopart",
    "nophist",
    "noplot",
    "nopmaxnorm",
    "nopredefinedner",
    "nopreprocess",
    "nopretty",
    "noprint",
    "noprob",
    "noprofile",
    "nopromaxnorm",
    "noprompt",
    "nopvalue",
    "noqkb",
    "nor",
    "norc",
    "nored",
    "noremerge",
    "noreml",
    "noreplace",
    "noreportline",
    "norestore",
    "norestoremissing",
    "noretry",
    "norm",
    "normal",
    "normalize",
    "normaltest",
    "noroman",
    "noromhex",
    "norow",
    "nortr",
    "norwegian",
    "nos",
    "nosastags",
    "noscale",
    "noscan",
    "noscores",
    "nose",
    "noseps",
    "nosignals",
    "nosimple",
    "nosort",
    "nosortmsg",
    "nosparse",
    "nosquare",
    "nosrc",
    "nossl",
    "nostand",
    "nostd",
    "nostderr",
    "nostimer",
    "nostore",
    "nosubpixel",
    "nosum",
    "nosumlabel",
    "nosummary",
    "nosummaryprint",
    "nosumpr",
    "nosumprint",
    "notabcontents",
    "notable",
    "notables",
    "note",
    "nothreads",
    "notie",
    "notrace",
    "notrans",
    "notranspose",
    "notrap",
    "notrimblanks",
    "notrimmiss",
    "noulb",
    "nounikey",
    "nounikeys",
    "nouniquekey",
    "nouniquekeys",
    "noupdate",
    "noutil",
    "novalidatewarning",
    "novalues",
    "novarcontents",
    "nowall",
    "nowarn",
    "nowarning",
    "nowarnrecurs",
    "noz",
    "nozero",
    "nozeroconstant",
    "nozeros",
    "nozip",
    "nparallel",
    "nparts",
    "npc",
    "npcmax",
    "nperturb",
    "nperturbedsamples",
    "nplot",
    "nplots",
    "nplus1",
    "nprincomp",
    "nprincompmax",
    "nprint",
    "nr",
    "nrelationships",
    "nrelts",
    "nrep",
    "nreplicates",
    "nresreq",
    "nrhs_range",
    "nsample",
    "nsamples",
    "nsamplestoverify",
    "nsim",
    "nsimulations",
    "nsr",
    "nsrc",
    "nstages",
    "nsurrogates",
    "nthin",
    "nthread",
    "nthreads",
    "ntick",
    "ntree",
    "ntrees",
    "ntruenull",
    "ntu",
    "number",
    "numbin",
    "numc_sas_type",
    "numchannels",
    "numreal",
    "numsamples",
    "numthreads",
    "nva",
    "nvars",
    "nway",
    "nwidth",
    "o",
    "oauth_bearer",
    "object",
    "objective",
    "objectlabel",
    "objsense",
    "obs",
    "observed",
    "ocoef",
    "oconfig",
    "ocrit",
    "oddsratio",
    "odsout",
    "offset",
    "oiter",
    "ols",
    "om",
    "omethod",
    "omitduplicate",
    "omitleadingblanks",
    "omittrailingblanks",
    "ondemand",
    "oozieurl",
    "opaque",
    "optc",
    "optcheck",
    "optimizer",
    "option",
    "options",
    "optol",
    "opttol",
    "or",
    "ord",
    "order",
    "orderall",
    "orderby",
    "ordered",
    "orderg",
    "ordergroups",
    "ordermo",
    "ordermodels",
    "orderspec",
    "ordersplit",
    "os",
    "osiris",
    "otrans",
    "out",
    "out2",
    "out_links",
    "out_nodes",
    "outa",
    "outacw",
    "outacweights",
    "outall",
    "outar",
    "outarray",
    "outbase",
    "outbootest",
    "outby",
    "outc",
    "outcard",
    "outcaslib",
    "outcdf",
    "outcif",
    "outclus",
    "outcomp",
    "outcompare",
    "outcomponent",
    "outcond",
    "outcont",
    "outcorr",
    "outcov",
    "outcov3",
    "outcp",
    "outcross",
    "outcrosscorr",
    "outd",
    "outdd",
    "outdecomp",
    "outdesign",
    "outdesignonly",
    "outdetails",
    "outdif",
    "outdiff",
    "outdir",
    "outdist",
    "outdistance",
    "outdocmatch",
    "outdocpro",
    "outdocumentlinks",
    "outdraw",
    "oute",
    "outedge",
    "outerror",
    "outest",
    "outevent",
    "outexcludedcompounds",
    "outextrap",
    "outf",
    "outfact",
    "outfile",
    "outfit",
    "outfmsg",
    "outfor",
    "outfreq",
    "outgraphlist",
    "outh",
    "outhistory",
    "outhits",
    "outindep",
    "outinducingpoints",
    "outinfeasible",
    "outinterval",
    "outintervaldetails",
    "outitemstore",
    "outiter",
    "outjac",
    "outk",
    "outl",
    "outlag",
    "outlength",
    "outlevelbinmap",
    "outlib",
    "outlier_fraction",
    "outlinks",
    "outloadings",
    "outlog",
    "outlowrank",
    "outmatch",
    "outmeasure",
    "outmodel",
    "outmodelinfo",
    "outn",
    "outnbhd",
    "outnet",
    "outnetwork",
    "outnodes",
    "outnoeq",
    "outnoequal",
    "outobj",
    "outobs",
    "outoutlier",
    "outp",
    "outpair",
    "outparent",
    "outparm",
    "outparms",
    "outparse",
    "outpath",
    "outpercent",
    "outperm",
    "outpost",
    "outprocinfo",
    "output",
    "outputindexmap",
    "outq",
    "outram",
    "outrep",
    "outrept",
    "outres",
    "outrulematch",
    "outs",
    "outsamp",
    "outsample",
    "outscalar",
    "outsdz",
    "outseason",
    "outseb",
    "outseed",
    "outselect",
    "outsequence",
    "outsim",
    "outsize",
    "outsort",
    "outspan",
    "outsparse",
    "outsscp",
    "outstat",
    "outstats",
    "outstatselect",
    "outstb",
    "outstore",
    "outsum",
    "outsurv",
    "outsused",
    "outsv",
    "outt",
    "outtable",
    "outtdr",
    "outtest",
    "outtrans",
    "outtree",
    "outtrend",
    "outtri",
    "outtype",
    "outvar",
    "outvariationalcov",
    "outvert",
    "outvif",
    "outvr",
    "outweight",
    "outwgt",
    "over",
    "overlap",
    "override",
    "overwrite",
    "p",
    "p1",
    "p10",
    "p20",
    "p25",
    "p30",
    "p40",
    "p5",
    "p50",
    "p60",
    "p70",
    "p75",
    "p80",
    "p90",
    "p95",
    "p99",
    "pack",
    "package",
    "pad",
    "page",
    "pagebreak",
    "pagecachelimit",
    "pagenum",
    "pagenumber",
    "pages",
    "pagesize",
    "pall",
    "paradiv",
    "paralel1",
    "paralel2",
    "parallel1",
    "parallel2",
    "parallelization",
    "param",
    "parent",
    "parenting",
    "paretomax",
    "parks",
    "parmentry",
    "parmin",
    "parminfo",
    "parmlabelstyle",
    "parmlist",
    "parmname",
    "parmout",
    "parms",
    "parmsdata",
    "parmstyle",
    "parmtol",
    "parprefix",
    "parteff",
    "partfit",
    "partial",
    "partind",
    "partition",
    "password",
    "passwordfile",
    "passwordx",
    "pastmin",
    "path",
    "pattern",
    "payment",
    "payoffs",
    "pbo",
    "pboxcoxtable",
    "pbt",
    "pce",
    "pcoef",
    "pcomit",
    "pconfig",
    "pconv",
    "pcorr",
    "pcov",
    "pcoves",
    "pctldef",
    "pctlevel",
    "pctlmtd",
    "pctlpts",
    "pctndec",
    "pctsup",
    "pctsupport",
    "pdata",
    "pde",
    "pdeterm",
    "pdf",
    "pdigits",
    "pdp",
    "pdprefix",
    "pearson",
    "penalty",
    "pentry",
    "percent",
    "percentile",
    "percentilemaxiterations",
    "percentiles",
    "percentiletolerance",
    "periodogram",
    "perm",
    "permcode",
    "permutation",
    "perplexity",
    "pes",
    "pestim",
    "pfdr",
    "pfinal",
    "pfit",
    "pfitrow",
    "pgm",
    "ph",
    "phi",
    "phis",
    "phistory",
    "phistparms",
    "pi0",
    "pic",
    "pin",
    "pinavdata",
    "pineigval",
    "pineigvec",
    "pinin",
    "pinit",
    "pinitial",
    "piter",
    "pjacpat",
    "pjp",
    "platcov",
    "platmom",
    "plc",
    "plikeoptions",
    "plot",
    "plotcs",
    "plotdata",
    "plotonly",
    "plotref",
    "plots",
    "plotsize",
    "pmaster",
    "pmat",
    "pmatrix",
    "pmdata",
    "pmedmod",
    "pnt",
    "pntpct",
    "pointobs",
    "pointpct",
    "points",
    "polelat",
    "polelong",
    "policyparam",
    "polychoric",
    "pomcov",
    "pominfo",
    "pool",
    "pooled",
    "popsize",
    "port",
    "portable",
    "pos",
    "posterr",
    "pout",
    "poutcomemod",
    "power",
    "pp",
    "pprefix",
    "ppsmodel",
    "pr2e",
    "pr2entry",
    "pr2s",
    "pr2stay",
    "prc",
    "pre",
    "precdata",
    "precision",
    "predefinedner",
    "predefinedsentiment",
    "predet",
    "predict",
    "predicted",
    "predictonly",
    "predpower",
    "prefilter",
    "prefix",
    "pregadj",
    "prep",
    "prepayments",
    "preplot",
    "preprocess",
    "preprocessrare",
    "prerotate",
    "prescol",
    "prescreening",
    "preselect",
    "presentatation",
    "preservedoccase",
    "preserverawbyvalues",
    "presol",
    "presolver",
    "presorted",
    "press",
    "prestol",
    "pretty",
    "pri",
    "price",
    "pricetype",
    "primal",
    "primalin",
    "primalout",
    "primaltol",
    "primat",
    "print",
    "printall",
    "printalltypes",
    "printdetails",
    "printfreq",
    "printids",
    "printidvars",
    "printinternalnames",
    "printlevel",
    "printlevel2",
    "printout",
    "printtarget",
    "printtiming",
    "priority",
    "priors",
    "privec",
    "pro",
    "probe",
    "probin",
    "probt",
    "processname",
    "processvalue",
    "profile",
    "program",
    "project",
    "projectname",
    "projectsummary",
    "projname",
    "promote",
    "prompt",
    "propcov",
    "propdist",
    "proportion",
    "proportionvariance",
    "propvar",
    "propvariance",
    "provider",
    "proxy_auth_basic",
    "proxy_auth_negotiate",
    "proxyhost",
    "proxypassword",
    "proxyport",
    "proxyusername",
    "prt",
    "prunefraction",
    "prunethreshold",
    "pruningtable",
    "psdata",
    "pseudo",
    "pseudo_quantile",
    "psh",
    "pshort",
    "pss",
    "psscp",
    "pstat",
    "psum",
    "psummary",
    "ptrans",
    "ptreatmod",
    "ptruenull",
    "pure",
    "purge",
    "pushstatus",
    "puttolog",
    "pvec",
    "pw",
    "pweight",
    "pwidth",
    "pwreq",
    "q1",
    "q3",
    "qfac",
    "qkb",
    "qmarkers",
    "qmax",
    "qmethod",
    "qntldef",
    "qpoints",
    "qpsdata",
    "qq",
    "qrange",
    "qscalefac",
    "qtol",
    "quantile",
    "quartiles",
    "query",
    "queuesize",
    "quoting",
    "r",
    "r3name",
    "radians",
    "radius",
    "random",
    "randomseed",
    "range",
    "rangedata",
    "rangedecimal",
    "rangekeyvar",
    "rank",
    "ranks",
    "rankscore",
    "rankthreshold",
    "ranone",
    "rantwo",
    "ranuni",
    "rate",
    "ratio",
    "rattrmap",
    "raw",
    "rbaimp",
    "rc",
    "rci",
    "rconv",
    "rconverge",
    "rdf",
    "rdprefix",
    "re",
    "read",
    "readadd",
    "readaddparm",
    "recdiff",
    "recfm",
    "recordid",
    "recordidtype",
    "red",
    "reduce",
    "reduced",
    "reduceout",
    "reduceput",
    "reduceputobs",
    "reduceputvalues",
    "redundancy",
    "ref",
    "refcol",
    "refdata",
    "reference",
    "referencedata",
    "reflines",
    "refresh",
    "refstruct",
    "reg",
    "region",
    "registry",
    "regl1",
    "regl2",
    "rei",
    "reiterate",
    "relobjgap",
    "remerge",
    "rename",
    "reobsinfo",
    "reorder",
    "rep",
    "repempty",
    "replace",
    "replications",
    "reponly",
    "report",
    "reportline",
    "repository",
    "reps",
    "repweightstype",
    "res",
    "resdata",
    "resetdelim",
    "resfunc",
    "residest",
    "residual",
    "residuals",
    "resin",
    "reslevel",
    "resol",
    "resolution",
    "resourcein",
    "resourceout",
    "resourcesched",
    "resout",
    "resporder",
    "ressched",
    "rest",
    "restart",
    "restarts",
    "restore",
    "restrict",
    "resusage",
    "retainchoose",
    "returnstatus",
    "reuse",
    "reverse",
    "rf",
    "rfc_string",
    "rh",
    "rho",
    "ridge",
    "riter",
    "rmsstd",
    "robust",
    "robustscale",
    "rocoptions",
    "role",
    "rolearn",
    "rolename",
    "romcol",
    "romfont",
    "romhex",
    "romht",
    "root",
    "rorder",
    "rotate",
    "round",
    "rout",
    "row",
    "rows",
    "rp",
    "rpd",
    "rpr",
    "rprefix",
    "rs",
    "rsched",
    "rschedule",
    "rsq",
    "rsquare",
    "rt",
    "rts",
    "rules",
    "s",
    "salpha",
    "samplingrate",
    "sampobs",
    "samppct",
    "samppct2",
    "samppctevt",
    "samprate",
    "sampsize",
    "sas",
    "sasautos",
    "sasjar",
    "sastags",
    "savage",
    "save",
    "save_only_if_optimal",
    "savehash",
    "savesequtransmap",
    "savetransactions",
    "scale",
    "scaledipwflag",
    "scaleexp",
    "scan",
    "sched",
    "schedout",
    "schedres",
    "schedtime",
    "schedule",
    "sco",
    "scond",
    "score",
    "scoredata",
    "scoreinfo",
    "scoremethod",
    "scoremod",
    "scoreprole",
    "scorerepository",
    "scores",
    "scoreseed",
    "scoring",
    "scree",
    "screen",
    "script",
    "sdata",
    "sdiag",
    "se",
    "seasonality",
    "seasons",
    "seb",
    "seconds",
    "secret",
    "secureluatoken",
    "seed",
    "seedby",
    "select",
    "selectall",
    "selectbase",
    "selectevent",
    "selectinput",
    "selectiondepth",
    "selectlabel",
    "selectname",
    "selectnlotech",
    "selectout",
    "selflinks",
    "sentences",
    "sep",
    "separator",
    "separators",
    "server",
    "serverauthdomain",
    "service",
    "serviceinfo",
    "session",
    "sessref",
    "sessuuid",
    "setcascmplib",
    "setcascmpopt",
    "setcmplib",
    "setcmpopt",
    "setfinishmilestone",
    "severityest",
    "severitystore",
    "sevstore",
    "sganno",
    "sgd",
    "sgio",
    "shape",
    "sho",
    "short",
    "show_comment",
    "showall",
    "showprogress",
    "showroman",
    "showti",
    "si",
    "sid",
    "sidak",
    "side",
    "sided",
    "sides",
    "sigcorr",
    "sigiter",
    "siglevel",
    "sign",
    "sigsq",
    "sim",
    "similar",
    "simmethod",
    "simple",
    "simpletol",
    "simreport",
    "sin",
    "sing",
    "singchol",
    "singden",
    "singhess",
    "single",
    "singleechelon",
    "singlerun",
    "singparm",
    "singres",
    "singsweep",
    "singular",
    "singular1",
    "singular2",
    "singularmsg",
    "singvar",
    "size",
    "skew",
    "skewness",
    "skip",
    "skip_seq_rows",
    "sle",
    "slentry",
    "slibref",
    "slmw",
    "slpool",
    "sls",
    "slstay",
    "sm",
    "smc",
    "smethod",
    "smiles",
    "smooth",
    "smoothoptions",
    "smsg",
    "snorm",
    "soapaction",
    "socket",
    "sol",
    "solve",
    "solver",
    "solver2",
    "sort",
    "sortedby",
    "sortmsg",
    "sortnames",
    "sortseq",
    "sortsize",
    "sou",
    "source",
    "sp",
    "space",
    "spacedata",
    "spaces",
    "span",
    "spanrows",
    "sparse",
    "sparsedata",
    "spcorr",
    "spearman",
    "spec",
    "specbase",
    "specialindices",
    "specialmissing",
    "speclabel",
    "specname",
    "specs",
    "spectrumseries",
    "spill",
    "split",
    "splitonce",
    "splitsize",
    "sprecision",
    "spss",
    "sqpcorr",
    "sqspcorr",
    "sr",
    "ss2",
    "sscp",
    "ssl",
    "st",
    "stack",
    "stacking",
    "stackods",
    "stackodsoutput",
    "stagein",
    "standard",
    "standardize",
    "standardized_labels",
    "standardizedlabels",
    "standardizedlabelsout",
    "start",
    "startat",
    "startdate",
    "startglm",
    "startsum",
    "stat",
    "state",
    "stateinfo",
    "static",
    "statistics",
    "stats",
    "status",
    "stb",
    "std",
    "stdcall",
    "stddev",
    "stddifbd",
    "stderr",
    "stdmean",
    "stdmethod",
    "stdonly",
    "stdscores",
    "step",
    "stepbon",
    "stepboot",
    "stepperm",
    "stepsid",
    "stepsize",
    "stimer",
    "stmtorder",
    "stop",
    "stop_dg",
    "stop_di",
    "stop_pi",
    "stopcriterion",
    "stopontrunc",
    "stopprob",
    "store",
    "stouffer",
    "stretch",
    "strict",
    "strongiter",
    "stronglen",
    "structpack",
    "structure",
    "style",
    "subgrad",
    "subgradient",
    "subgroupname",
    "subgroupvalue",
    "submit",
    "subpixel",
    "suffix",
    "sum",
    "sumlabel",
    "summary",
    "summarycontents",
    "summaryname",
    "summaryout",
    "sumonly",
    "sumpart",
    "sumsize",
    "sumwgt",
    "sup_lift",
    "sup_pct",
    "suppct",
    "support",
    "supportrange",
    "suppressobswarn",
    "sur",
    "sv",
    "svddocpro",
    "svds",
    "svdu",
    "swedish",
    "symbc",
    "symbd",
    "symbe",
    "symbol",
    "symbolc",
    "symbold",
    "symbole",
    "symmetry",
    "symsize",
    "syntaxerrors",
    "sysnr",
    "system",
    "t",
    "table",
    "tabledistribution",
    "tableout",
    "tag",
    "tagsort",
    "tape",
    "targaccept",
    "targaccepti",
    "target",
    "task",
    "tau",
    "tc",
    "tcorr",
    "tcov",
    "tdp",
    "tdprefix",
    "te",
    "tech",
    "technique",
    "tempexpress",
    "template",
    "tempnames",
    "termid",
    "terminate",
    "terminfo",
    "terms",
    "tes",
    "test",
    "testdata",
    "testhtml",
    "testinput",
    "testlist",
    "testlisterr",
    "testout",
    "testoutd",
    "testurls",
    "text",
    "theta0",
    "thin",
    "thr",
    "threads",
    "threshdist",
    "threshold",
    "tickpos",
    "ties",
    "time",
    "timelim",
    "timelist",
    "timeout",
    "timeprint",
    "timetype",
    "timing",
    "tip",
    "tiprefix",
    "title",
    "tmplout",
    "to",
    "tobsno",
    "tokenizer",
    "tokens",
    "tol",
    "tolerance",
    "tollike",
    "topmodels",
    "tost",
    "total",
    "totalss",
    "toteff",
    "tpr",
    "tprefix",
    "trace",
    "traininmem",
    "trans",
    "transactionseparator",
    "translate",
    "transpose",
    "trantab",
    "trap",
    "treechar",
    "trend",
    "trim",
    "trimblanks",
    "trimmed",
    "truncate",
    "ts",
    "tsscp",
    "tst",
    "tstandard",
    "tsu",
    "tsuffix",
    "tunewt",
    "typ",
    "type",
    "u",
    "ubufsize",
    "ucc",
    "uclm",
    "uclsum",
    "ucorr",
    "ucov",
    "udfs",
    "ultra",
    "ultraheywood",
    "una",
    "unadjusted",
    "uncorrecteddf",
    "undef",
    "undo_policy",
    "uniform",
    "uniformaxes",
    "uninstall",
    "uniout",
    "unique",
    "uniqueout",
    "unit",
    "units",
    "unstd",
    "unstdize",
    "unt",
    "untie",
    "upcase",
    "upcaseall",
    "upd",
    "update",
    "update_display_names",
    "url",
    "usecondatavars",
    "useconstantcolumn",
    "usegpu",
    "usemiss",
    "user",
    "userid",
    "username",
    "usesashelp",
    "uss",
    "usscp",
    "usscp2",
    "uti",
    "utilities",
    "v6transport",
    "valdata",
    "validate",
    "validationtable",
    "value",
    "var",
    "varassign",
    "vardef",
    "varfuzz",
    "varheader",
    "variables",
    "varlen",
    "varmethod",
    "varnum",
    "varout",
    "vars_to_try",
    "varscale",
    "varsel",
    "varselect",
    "varss",
    "varsum",
    "vaxis",
    "vc",
    "vcomp",
    "vd",
    "vdep",
    "ve",
    "verbose",
    "verify",
    "version",
    "view",
    "viewtodata",
    "vii",
    "vn",
    "vname",
    "vote",
    "vpages",
    "vpercent",
    "vprefix",
    "vreg",
    "vsing",
    "vsingular",
    "vsymbolc",
    "vsymbold",
    "vsymbole",
    "wallcolor",
    "warn",
    "warning",
    "warnrecurs",
    "wcorr",
    "wcov",
    "wdep",
    "webhdfsurl",
    "webpassword",
    "webusername",
    "weight",
    "weighted",
    "west",
    "westlong",
    "wf",
    "wfhdfspath",
    "wframe",
    "where",
    "whereformat",
    "whereup",
    "whiteprefix",
    "whitetest",
    "width",
    "windowsize",
    "winsor",
    "winsorized",
    "winsorrate",
    "wmat",
    "wn",
    "wname",
    "woe",
    "woeadjust",
    "workdata",
    "workday",
    "worksize",
    "wp",
    "wpen",
    "wpenalty",
    "wprefix",
    "wreg",
    "wridge",
    "write",
    "wsscp",
    "xattr",
    "xcode",
    "xconv",
    "xdata",
    "xfervars",
    "xmlformat",
    "xpxi",
    "xref",
    "xsize",
    "xsl",
    "xslt",
    "xtol",
    "y",
    "ybetween",
    "yraheadout",
    "zerobased",
    "zeroest",
    "zeta",
    "zsparse"
  ],
  perProc: {
    ACCELERATOR: [
      "library"
    ],
    ACECLUS: [
      "absolute",
      "converge",
      "data",
      "initial",
      "maxiter",
      "method",
      "metric",
      "mpairs",
      "n",
      "noprint",
      "out",
      "outstat",
      "p",
      "percent",
      "pp",
      "prefix",
      "proportion",
      "qq",
      "short",
      "sing",
      "singular",
      "t",
      "threshold"
    ],
    ADAPTIVEREG: [
      "data",
      "details",
      "epsilon",
      "namelen",
      "nloptions",
      "nothreads",
      "outdesign",
      "plots",
      "seed",
      "singular",
      "testdata",
      "threads",
      "valdata"
    ],
    ANOM: [
      "anno",
      "annotate",
      "box",
      "data",
      "gout",
      "limits",
      "summary",
      "table"
    ],
    ANOVA: [
      "data",
      "manova",
      "multipass",
      "namelen",
      "order",
      "outstat",
      "plots"
    ],
    APPEND: [
      "appendver",
      "base",
      "data",
      "encryptkey",
      "force",
      "getsort",
      "new",
      "nowarn",
      "out"
    ],
    ARIMA: [
      "data",
      "out",
      "plots"
    ],
    ASSESS: [
      "data",
      "maxiter",
      "nbins",
      "ncuts",
      "nthreads"
    ],
    ASSESSBIAS: [
      "cutoff",
      "data",
      "nbins",
      "ncuts",
      "selectiondepth"
    ],
    ASTORE: [],
    AUTOREG: [
      "covout",
      "data",
      "outest",
      "plots"
    ],
    BART: [
      "alpha",
      "applyroworder",
      "assignmissing",
      "binmethod",
      "data",
      "leafsigmak",
      "minleafsize",
      "nbi",
      "nbins",
      "ndistchains",
      "nmc",
      "nmcdist",
      "noclprint",
      "nthin",
      "ntree",
      "ordersplit",
      "restore",
      "seed",
      "traininmem"
    ],
    BCHOICE: [
      "accepttol",
      "alg",
      "algorithm",
      "data",
      "diag",
      "diagnostics",
      "dic",
      "hitprob",
      "hitprobability",
      "inf",
      "logpost",
      "maxtune",
      "mchist",
      "mchistory",
      "mintune",
      "nbi",
      "nmc",
      "noclprint",
      "nthin",
      "nthread",
      "nthreads",
      "ntu",
      "out",
      "outpost",
      "plots",
      "scale",
      "seed",
      "statistics",
      "stats",
      "targaccept",
      "thin",
      "tunewt"
    ],
    BINNING: [
      "binmissing",
      "data",
      "fuzzycompare",
      "method",
      "missingbinstats",
      "missingevalnonevent",
      "nthreads",
      "numbin",
      "percentilemaxiterations",
      "percentiletolerance",
      "raw",
      "woe"
    ],
    BNET: [
      "alpha",
      "bestmodel",
      "data",
      "indeptest",
      "maxparents",
      "mialpha",
      "missingint",
      "missingnom",
      "nbin",
      "nthreads",
      "numbin",
      "outnet",
      "outnetwork",
      "parenting",
      "prescreening",
      "printtarget",
      "structure",
      "varselect"
    ],
    BOM: [
      "data",
      "duplicate",
      "indbom",
      "noutil",
      "nparts",
      "nrelationships",
      "nrelts",
      "out",
      "pmaster",
      "pmdata",
      "psdata",
      "summaryout",
      "sumpart"
    ],
    BOOLRULE: [
      "data",
      "doc",
      "docid",
      "docinfo",
      "gneg",
      "gpos",
      "maxcandidates",
      "maxcands",
      "maxtriesin",
      "maxtriesout",
      "minsupports",
      "mneg",
      "mpos",
      "termid",
      "terminfo"
    ],
    BOXPLOT: [
      "anno",
      "annotate",
      "box",
      "data",
      "gout",
      "hist",
      "history"
    ],
    CAEFFECT: [
      "data",
      "inference",
      "method",
      "pomcov",
      "pominfo",
      "scaledipwflag"
    ],
    CALIS: [
      "all",
      "alphaecv",
      "alpharms",
      "asc",
      "asing",
      "asingular",
      "asycov",
      "aug",
      "augment",
      "basefit",
      "basefunc",
      "biaskur",
      "chicorr",
      "chicorrect",
      "closefit",
      "corr",
      "correlation",
      "cov",
      "covariance",
      "covsing",
      "data",
      "de",
      "demphas",
      "dfe",
      "dfr",
      "dfred",
      "dfreduce",
      "edf",
      "effpart",
      "estdata",
      "extendpath",
      "fconv",
      "fdcode",
      "ftol",
      "g4",
      "gconv",
      "genpath",
      "gtol",
      "ha",
      "hessalg",
      "inbasefit",
      "inest",
      "inmodel",
      "inram",
      "instep",
      "invar",
      "inweight",
      "inwgt",
      "inwgtinv",
      "ku",
      "kurtosis",
      "linesearch",
      "lis",
      "lsp",
      "lsprecision",
      "maxfu",
      "maxfunc",
      "maxit",
      "maxiter",
      "meanstr",
      "met",
      "method",
      "mod",
      "modification",
      "msing",
      "msingular",
      "noadjdf",
      "nobs",
      "nodi",
      "nodiag",
      "noindextype",
      "noint",
      "nomeanstr",
      "nomod",
      "noorderspec",
      "nop",
      "noparmname",
      "noprint",
      "nose",
      "nostand",
      "nostderr",
      "om",
      "omethod",
      "orderall",
      "orderg",
      "ordergroups",
      "ordermo",
      "ordermodels",
      "orderspec",
      "outest",
      "outfit",
      "outjac",
      "outmodel",
      "outram",
      "outstat",
      "outweight",
      "outwgt",
      "pall",
      "parmname",
      "parteff",
      "pce",
      "pcorr",
      "pcoves",
      "pde",
      "pdeterm",
      "pes",
      "pestim",
      "pin",
      "pinitial",
      "pjacpat",
      "pjp",
      "platcov",
      "platmom",
      "plc",
      "plot",
      "plots",
      "pmat",
      "pre",
      "predet",
      "pri",
      "primat",
      "print",
      "privec",
      "psh",
      "pshort",
      "psum",
      "psummary",
      "pvec",
      "pw",
      "pweight",
      "radius",
      "random",
      "rdf",
      "readadd",
      "readaddparm",
      "res",
      "residual",
      "ridge",
      "salpha",
      "se",
      "short",
      "simple",
      "sing",
      "singular",
      "slmw",
      "sm",
      "smethod",
      "sp",
      "sprecision",
      "start",
      "stderr",
      "summary",
      "te",
      "tech",
      "technique",
      "toteff",
      "ucorr",
      "ucov",
      "upd",
      "update",
      "vardef",
      "vsing",
      "vsingular",
      "wpen",
      "wpenalty",
      "wridge"
    ],
    CALLRFC: [
      "abapfm",
      "abapprog",
      "ashost",
      "client",
      "destination",
      "gateway_host",
      "gateway_service",
      "group",
      "gwhost",
      "gwserv",
      "ie3_reverse",
      "ieee_reverse",
      "language",
      "libref",
      "mshost",
      "numc_sas_type",
      "password",
      "passwordx",
      "r3name",
      "rfc_string",
      "sysnr",
      "trace",
      "user"
    ],
    CANCORR: [
      "all",
      "b",
      "clb",
      "corr",
      "corrb",
      "data",
      "edf",
      "int",
      "mstat",
      "ncan",
      "noint",
      "noprint",
      "out",
      "outstat",
      "parprefix",
      "pcorr",
      "prefix",
      "probt",
      "rdf",
      "red",
      "redundancy",
      "seb",
      "short",
      "simple",
      "sing",
      "singular",
      "smc",
      "spcorr",
      "sqpcorr",
      "sqspcorr",
      "stb",
      "t",
      "vdep",
      "vn",
      "vname",
      "vprefix",
      "vreg",
      "wdep",
      "wn",
      "wname",
      "wp",
      "wprefix",
      "wreg"
    ],
    CANDISC: [
      "all",
      "anova",
      "bcorr",
      "bcov",
      "bsscp",
      "data",
      "distance",
      "mahalanobis",
      "ncan",
      "noprint",
      "out",
      "outstat",
      "pcorr",
      "pcov",
      "prefix",
      "psscp",
      "short",
      "simple",
      "singular",
      "stdmean",
      "tcorr",
      "tcov",
      "tsscp",
      "wcorr",
      "wcov",
      "wsscp"
    ],
    CAPABILITY: [
      "all",
      "alpha",
      "anno",
      "annotate",
      "checkindices",
      "cibasic",
      "cipctldf",
      "cipctlnormal",
      "ciprobex",
      "ciquantdf",
      "ciquantnormal",
      "cpma",
      "data",
      "def",
      "exclnpwgt",
      "formchar",
      "freq",
      "gout",
      "lineprinter",
      "location",
      "loccount",
      "mode",
      "modes",
      "mu0",
      "nextrobs",
      "nextrval",
      "noprint",
      "normal",
      "normaltest",
      "outtable",
      "pctldef",
      "robustscale",
      "round",
      "spec",
      "specialindices",
      "specs",
      "trim",
      "trimmed",
      "vardef",
      "winsorized"
    ],
    CARDINALITY: [
      "data",
      "maxlevels",
      "order",
      "outcard",
      "outdetails"
    ],
    CAS: [],
    CASUTIL: [
      "incaslib",
      "outcaslib",
      "session",
      "sessref"
    ],
    CATALOG: [
      "c",
      "cat",
      "catalog",
      "entrytype",
      "et",
      "force",
      "kill"
    ],
    CATMOD: [
      "data",
      "namelen",
      "noprint",
      "order"
    ],
    CATTRANSFORM: [
      "binmissing",
      "data",
      "distinctcountlimit",
      "missingevalnonevent",
      "nbins",
      "outlevelbinmap",
      "prefix",
      "preprocessrare"
    ],
    CAUSALDISCOVERY: [],
    CAUSALGRAPH: [
      "common",
      "compact",
      "cycles",
      "disconnect",
      "disconnected",
      "imap",
      "inmodel",
      "list",
      "maxlist",
      "maxsize",
      "method",
      "min",
      "minimal",
      "nolist",
      "noprint",
      "nosort",
      "nthreads",
      "ordermodels",
      "outmodel",
      "psummary"
    ],
    CAUSALMED: [
      "all",
      "alpha",
      "casecontrol",
      "data",
      "decomp",
      "desc",
      "descend",
      "descending",
      "nloptions",
      "noprint",
      "nthreads",
      "pall",
      "pmedmod",
      "poutcomemod",
      "pshort",
      "psummary",
      "resporder",
      "rorder",
      "singular",
      "threads"
    ],
    CAUSALTRT: [
      "all",
      "alpha",
      "atet",
      "att",
      "covdiffps",
      "data",
      "desc",
      "descend",
      "descending",
      "method",
      "namelen",
      "nloptions",
      "noeffect",
      "noprint",
      "nthreads",
      "order",
      "pall",
      "plots",
      "poutcomemod",
      "ppsmodel",
      "pregadj",
      "ptreatmod",
      "rorder",
      "singular",
      "threads"
    ],
    CCDM: [
      "adjsev",
      "adjustedseverity",
      "countstore",
      "data",
      "ignorecov",
      "ignoreparmcovariance",
      "maxcount",
      "maxcountdraw",
      "noprint",
      "nperturb",
      "nperturbedsamples",
      "nrep",
      "nreplicates",
      "outdraw",
      "outsample",
      "pctldef",
      "print",
      "seed",
      "severityest",
      "severitystore",
      "sevstore",
      "vardef"
    ],
    CCOPULA: [
      "data",
      "printtiming"
    ],
    CESM: [],
    CIMPORT: [
      "c",
      "cat",
      "catalog",
      "compress",
      "d",
      "data",
      "ds",
      "eet",
      "encodinginfo",
      "et",
      "extendformat",
      "extendsn",
      "extendvar",
      "file",
      "force",
      "infile",
      "isfileutf8",
      "l",
      "lib",
      "library",
      "libref",
      "memtype",
      "mt",
      "n",
      "nedit",
      "new",
      "noedit",
      "nosrc",
      "nsrc",
      "sort",
      "tape",
      "upcase",
      "y"
    ],
    CLP: [
      "actdata",
      "activity",
      "allsolns",
      "condata",
      "dem",
      "dm",
      "dom",
      "domain",
      "dpr",
      "findall",
      "findallsolns",
      "maxsolns",
      "maxtime",
      "nopreprocess",
      "out",
      "preprocess",
      "resdata",
      "resin",
      "restarts",
      "schedout",
      "schedres",
      "schedtime",
      "schedule",
      "showprogress",
      "timetype",
      "usecondatavars",
      "varassign",
      "varselect"
    ],
    CLUSTER: [
      "beta",
      "ccc",
      "data",
      "dim",
      "hybrid",
      "k",
      "method",
      "mode",
      "noeigen",
      "noid",
      "nonorm",
      "noprint",
      "nosquare",
      "notie",
      "outtree",
      "p",
      "penalty",
      "plots",
      "print",
      "pseudo",
      "r",
      "rmsstd",
      "rsq",
      "rsquare",
      "simple",
      "standard",
      "std",
      "trim"
    ],
    CNTSELECT: [
      "corrb",
      "covb",
      "covest",
      "data",
      "groupid",
      "maxfu",
      "maxfunc",
      "maxit",
      "maxiter",
      "maxtime",
      "method",
      "noprint",
      "printall",
      "printinternalnames",
      "printtiming",
      "store"
    ],
    COMPARE: [
      "all",
      "allobs",
      "allstats",
      "allvars",
      "b",
      "base",
      "brief",
      "briefsummary",
      "c",
      "comp",
      "compare",
      "crit",
      "criteria",
      "criterion",
      "data",
      "error",
      "fuzz",
      "list",
      "listall",
      "listbase",
      "listbaseobs",
      "listbasevar",
      "listcomp",
      "listcompare",
      "listcompareobs",
      "listcomparevar",
      "listcomparevars",
      "listcompobs",
      "listcompvar",
      "listeq",
      "listequal",
      "listequalvar",
      "listeqvar",
      "listobs",
      "listvar",
      "m",
      "maxprint",
      "meth",
      "method",
      "nodate",
      "nomiss",
      "nomiss1",
      "nomiss2",
      "nomissbase",
      "nomisscomp",
      "nomisscompare",
      "nomissing",
      "noobs",
      "noprint",
      "nosum",
      "nosummary",
      "note",
      "novalues",
      "out",
      "outall",
      "outbase",
      "outcomp",
      "outcompare",
      "outdif",
      "outdiff",
      "outnoeq",
      "outnoequal",
      "outpercent",
      "outstats",
      "printall",
      "statistics",
      "stats",
      "trans",
      "transpose",
      "warn",
      "warning"
    ],
    COMPILE: [
      "data",
      "details",
      "env",
      "flow",
      "hide",
      "inlib",
      "label",
      "library",
      "list",
      "listall",
      "listcode",
      "listdep",
      "listmeth",
      "listprog",
      "listsource",
      "nodetails",
      "noflow",
      "noprint",
      "notrace",
      "out",
      "outlib",
      "package",
      "print",
      "purge",
      "trace",
      "xref"
    ],
    COMPUTAB: [
      "cdec",
      "cspace",
      "cwidth",
      "data",
      "fuzz",
      "initmiss",
      "noprint",
      "nortr",
      "notrans",
      "notranspose",
      "options",
      "out",
      "rts",
      "sumonly"
    ],
    CONDENSEIMAGES: [
      "data",
      "groupedchannels",
      "height",
      "numchannels",
      "width"
    ],
    CONTENTS: [
      "centiles",
      "data",
      "details",
      "directory",
      "encryptkey",
      "fmtlen",
      "memtype",
      "mt",
      "mtype",
      "nodetails",
      "nods",
      "noprint",
      "order",
      "out",
      "out2",
      "short",
      "varnum"
    ],
    COPULA: [
      "data"
    ],
    COPY: [
      "accel",
      "alter",
      "clone",
      "constraint",
      "datecopy",
      "encryptkey",
      "force",
      "in",
      "indd",
      "index",
      "inlib",
      "memtype",
      "move",
      "mt",
      "mtype",
      "noaccel",
      "noclone",
      "out",
      "outdd",
      "outlib",
      "override"
    ],
    CORR: [
      "alpha",
      "best",
      "biasadj",
      "cov",
      "csscp",
      "data",
      "exclnpwgt",
      "exclnpwgts",
      "fisher",
      "hoeffding",
      "kendall",
      "nocorr",
      "nomiss",
      "noprint",
      "noprob",
      "nosimple",
      "out",
      "outh",
      "outk",
      "outp",
      "outs",
      "pearson",
      "plots",
      "rank",
      "singular",
      "spearman",
      "sscp",
      "type",
      "vardef"
    ],
    CORRELATION: [
      "alpha",
      "best",
      "cov",
      "csscp",
      "data",
      "exclnpwgt",
      "exclnpwgts",
      "nocorr",
      "nomiss",
      "noprob",
      "nosimple",
      "outp",
      "rank",
      "sscp",
      "vardef"
    ],
    CORRESP: [
      "all",
      "ben",
      "benzecri",
      "binary",
      "cel",
      "cellchi2",
      "col",
      "column",
      "cp",
      "cro",
      "cross",
      "data",
      "dev",
      "deviation",
      "dim",
      "dimens",
      "exp",
      "expected",
      "fre",
      "freqout",
      "gre",
      "greenacre",
      "mca",
      "min",
      "mininertia",
      "missing",
      "noc",
      "nocolumn",
      "nop",
      "noprint",
      "nor",
      "norow",
      "nva",
      "nvars",
      "obs",
      "observed",
      "out",
      "outc",
      "outf",
      "plots",
      "pri",
      "print",
      "pro",
      "profile",
      "row",
      "rp",
      "sho",
      "short",
      "sin",
      "singular",
      "sou",
      "source",
      "una",
      "unadjusted"
    ],
    COUNTREG: [
      "absconv",
      "absfconv",
      "absftol",
      "absgconv",
      "absgtol",
      "abstol",
      "absxconv",
      "absxtol",
      "all",
      "corrb",
      "covb",
      "covest",
      "covout",
      "dampstep",
      "data",
      "ds",
      "fconv",
      "fconv2",
      "fsize",
      "ftol",
      "ftol2",
      "gconv",
      "groupid",
      "gtol",
      "hescal",
      "hs",
      "inhessian",
      "instep",
      "linesearch",
      "lis",
      "lsp",
      "lsprecision",
      "maxfu",
      "maxfunc",
      "maxit",
      "maxiter",
      "maxstep",
      "maxtime",
      "method",
      "minit",
      "miniter",
      "nonormalize",
      "noprint",
      "om",
      "omethod",
      "outest",
      "pall",
      "phis",
      "phistory",
      "phistparms",
      "pin",
      "pinit",
      "plots",
      "pshort",
      "psummary",
      "radius",
      "rest",
      "restart",
      "restore",
      "salpha",
      "sm",
      "smethod",
      "socket",
      "sp",
      "sprecision",
      "tech",
      "technique",
      "update",
      "wmat",
      "xconv",
      "xsize",
      "xtol"
    ],
    CPANEL: [
      "data",
      "nopart",
      "noprint",
      "printall"
    ],
    CPM: [
      "addact",
      "addallact",
      "caledata",
      "calendar",
      "collapse",
      "data",
      "date",
      "daylength",
      "daystart",
      "expand",
      "fbdate",
      "finishbefore",
      "fixfinish",
      "holidata",
      "holiday",
      "interval",
      "intper",
      "nacts",
      "nadj",
      "nnodes",
      "noutil",
      "nresreq",
      "out",
      "resin",
      "reslevel",
      "resourcein",
      "resourceout",
      "resourcesched",
      "resout",
      "ressched",
      "resusage",
      "rout",
      "rsched",
      "rschedule",
      "setfinishmilestone",
      "sin",
      "suppressobswarn",
      "workdata",
      "xfervars"
    ],
    CPORT: [
      "after",
      "asis",
      "c",
      "cat",
      "catalog",
      "con",
      "constraint",
      "d",
      "data",
      "datecopy",
      "ds",
      "eet",
      "et",
      "file",
      "gen",
      "generation",
      "index",
      "intype",
      "l",
      "lib",
      "library",
      "libref",
      "memtype",
      "mt",
      "nedit",
      "nocomp",
      "nocompress",
      "noedit",
      "nosrc",
      "nsrc",
      "out",
      "outlib",
      "outtype",
      "tape",
      "translate"
    ],
    CQLIM: [
      "corrb",
      "covb",
      "covest",
      "data",
      "itprint"
    ],
    CSPADE: [
      "data",
      "maxgap",
      "maxlen",
      "maxlength",
      "maxsize",
      "mingap",
      "pctsup",
      "pctsupport",
      "sup_pct",
      "suppct",
      "support",
      "table"
    ],
    CSPATIALREG: [
      "approximation",
      "corrb",
      "covb",
      "covest",
      "data",
      "maxfu",
      "maxfunc",
      "maxit",
      "maxiter",
      "maxtime",
      "method",
      "nonormalize",
      "noprint",
      "printall",
      "printinternalnames",
      "printtiming",
      "wmat"
    ],
    CSSM: [
      "breakpeaks",
      "data",
      "like",
      "noprint",
      "optimizer",
      "plots",
      "printall",
      "stateinfo",
      "zsparse"
    ],
    CUSUM: [
      "anno",
      "anno2",
      "annotate",
      "annotate2",
      "data",
      "formchar",
      "gout",
      "hist",
      "history",
      "limits",
      "lineprinter"
    ],
    DATA: [
      "_data_",
      "_last_",
      "_null_",
      "alter",
      "append",
      "bufno",
      "bufsize",
      "caslib",
      "cntllev",
      "compress",
      "copies",
      "debug",
      "dldmgaction",
      "drop",
      "duplicate",
      "encoding",
      "encrypt",
      "encryptkey",
      "extendobscounter",
      "fileclose",
      "firstobs",
      "genmax",
      "gennum",
      "idxname",
      "idxwhere",
      "in",
      "index",
      "keep",
      "label",
      "nesting",
      "nolist",
      "nomiss",
      "obs",
      "ondemand",
      "orderby",
      "outrep",
      "partition",
      "pgm",
      "pointobs",
      "promote",
      "pw",
      "pwreq",
      "read",
      "rename",
      "repempty",
      "replace",
      "reuse",
      "script",
      "sgio",
      "sortedby",
      "source",
      "spill",
      "stack",
      "tag",
      "tempexpress",
      "tempnames",
      "tobsno",
      "trantab",
      "type",
      "unique",
      "view",
      "where",
      "whereup",
      "write"
    ],
    DATAMETRICS: [
      "data",
      "format",
      "frequencies",
      "median",
      "minmax",
      "out",
      "threads"
    ],
    DATASETS: [
      "alter",
      "dd",
      "ddname",
      "details",
      "encryptkey",
      "force",
      "gennum",
      "kill",
      "lib",
      "library",
      "memtype",
      "mt",
      "mtype",
      "nodetails",
      "nolist",
      "noprint",
      "nowarn",
      "pw",
      "read"
    ],
    DATASOURCE: [
      "align",
      "ascii",
      "dbname",
      "dbtype",
      "ebcdic",
      "fameprint",
      "filetype",
      "frequency",
      "index",
      "infile",
      "interval",
      "lrecl",
      "out",
      "outall",
      "outby",
      "outcont",
      "outevent",
      "outselect",
      "recfm",
      "type"
    ],
    DATEKEYS: [
      "data",
      "lead",
      "maxerror",
      "sortnames"
    ],
    DBCSTAB: [
      "basetype",
      "btype",
      "catalog",
      "data",
      "dbcslang",
      "dblang",
      "desc",
      "force",
      "n",
      "name",
      "table",
      "verbose",
      "verify"
    ],
    DEEPPRICE: [
      "data"
    ],
    DELETE: [
      "alter",
      "data",
      "encryptkey",
      "gennum",
      "lib",
      "library",
      "memtype",
      "mt",
      "mtype"
    ],
    DFIL: [
      "noprint"
    ],
    DISCRIM: [
      "all",
      "anova",
      "bcorr",
      "bcov",
      "bsscp",
      "can",
      "canonical",
      "canprefix",
      "crosslist",
      "crosslisterr",
      "crossvalidate",
      "data",
      "distance",
      "k",
      "kernel",
      "kprop",
      "list",
      "listerr",
      "mahalanobis",
      "manova",
      "method",
      "metric",
      "ncan",
      "noclassify",
      "noprint",
      "out",
      "outcross",
      "outd",
      "outstat",
      "pcorr",
      "pcov",
      "pool",
      "posterr",
      "psscp",
      "r",
      "short",
      "simple",
      "singular",
      "slpool",
      "stdmean",
      "tcorr",
      "tcov",
      "testdata",
      "testlist",
      "testlisterr",
      "testout",
      "testoutd",
      "threshold",
      "tsscp",
      "wcorr",
      "wcov",
      "wsscp"
    ],
    DISPLAYIMAGES: [
      "data",
      "template"
    ],
    DISTANCE: [
      "absent",
      "add",
      "data",
      "fuzz",
      "initial",
      "method",
      "mult",
      "nomiss",
      "norm",
      "nostd",
      "out",
      "outsdz",
      "prefix",
      "rankscore",
      "replace",
      "reponly",
      "shape",
      "snorm",
      "stdonly",
      "undef",
      "vardef"
    ],
    DLMZEXPORT: [
      "basepath",
      "data",
      "deterministic",
      "inmodel",
      "inputindexmap",
      "ioutype",
      "loglevel",
      "objective",
      "singlerun"
    ],
    DLMZSCORE: [
      "basepath",
      "batchsize",
      "data",
      "deterministic",
      "inmodel",
      "inputindexmap",
      "ioutype",
      "loglevel",
      "nthreads",
      "objective",
      "singlerun",
      "tabledistribution"
    ],
    DLMZTRAIN: [
      "basepath",
      "cacheimages",
      "data",
      "droplast",
      "inmodel",
      "inputindexmap",
      "ioutype",
      "loglevel",
      "nthreads",
      "outmodel",
      "outputindexmap",
      "tabledistribution",
      "validationtable"
    ],
    DMSRVADM: [
      "host",
      "out",
      "password",
      "port",
      "userid"
    ],
    DMSRVDATASVC: [
      "blocksize",
      "data",
      "host",
      "missingvarsok",
      "noprint",
      "out",
      "parmlist",
      "password",
      "port",
      "service",
      "serviceinfo",
      "timeout",
      "trim",
      "userid"
    ],
    DMSRVPROCESSSVC: [
      "host",
      "noprint",
      "out",
      "parmlist",
      "password",
      "port",
      "service",
      "serviceinfo",
      "timeout",
      "userid"
    ],
    DOCUMENT: [
      "label",
      "name"
    ],
    DOWNLOAD: [
      "after",
      "binary",
      "constraint",
      "data",
      "datecopy",
      "extendsn",
      "gen",
      "in",
      "indd",
      "index",
      "infile",
      "inlib",
      "memtype",
      "mt",
      "mtype",
      "out",
      "outdd",
      "outfile",
      "outlib",
      "v6transport",
      "viewtodata",
      "xattr"
    ],
    DQLOCLST: [
      "out"
    ],
    DQMATCH: [
      "cluster",
      "cluster_blanks",
      "clusters_only",
      "data",
      "delimiter",
      "locale",
      "matchcode",
      "no_cluster_blanks",
      "nocluster_blanks",
      "nodelimiter",
      "out"
    ],
    DQSCHEME: [
      "bfd",
      "data",
      "nobfd",
      "noqkb",
      "out",
      "qkb"
    ],
    DS2: [
      "ansimode",
      "errorstop",
      "label",
      "libnames",
      "libs",
      "logicalexpr",
      "memsize",
      "msglimit",
      "msgorder",
      "noerrorstop",
      "nolabel",
      "noreportline",
      "number",
      "reportline",
      "scond",
      "sessref",
      "sessuuid",
      "stimer",
      "xcode"
    ],
    DSTODS2: [
      "in",
      "out",
      "outdir"
    ],
    DTREE: [
      "anno",
      "annotate",
      "autoscale",
      "cb",
      "cbest",
      "cc",
      "cd",
      "ce",
      "cl",
      "clink",
      "compress",
      "cp",
      "criterion",
      "csymbolc",
      "csymbold",
      "csymbole",
      "ct",
      "ctext",
      "des",
      "description",
      "display",
      "doanno",
      "doannotate",
      "errhandle",
      "font",
      "ftext",
      "gout",
      "graphics",
      "hs",
      "hsymbol",
      "ht",
      "htext",
      "imagemap",
      "l",
      "label",
      "lb",
      "lc",
      "legend",
      "lg",
      "lineprinter",
      "linka",
      "linkb",
      "linkc",
      "lp",
      "lstyle",
      "lstyleb",
      "lstylec",
      "lthick",
      "lthickb",
      "lwidth",
      "lwidthb",
      "maxprec",
      "maxwidth",
      "name",
      "noanno",
      "noannotate",
      "nocompress",
      "nocp",
      "nolabel",
      "nolegend",
      "nolg",
      "nopagenum",
      "nopagenumber",
      "norc",
      "noscale",
      "nosummary",
      "nowarning",
      "nwidth",
      "pagenum",
      "pagenumber",
      "payoffs",
      "probin",
      "rc",
      "rt",
      "stagein",
      "summary",
      "symbc",
      "symbd",
      "symbe",
      "symbolc",
      "symbold",
      "symbole",
      "target",
      "tolerance",
      "vc",
      "vd",
      "ve",
      "vsymbolc",
      "vsymbold",
      "vsymbole",
      "warning",
      "ybetween"
    ],
    DYNAMICLINEAR: [
      "data",
      "nsim",
      "nsimulations",
      "seed",
      "table"
    ],
    EEL: [
      "data",
      "endsubmit",
      "grouping",
      "inputkey",
      "mapping",
      "out",
      "pushstatus",
      "returnstatus",
      "rules",
      "static",
      "submit",
      "udfs"
    ],
    EFA: [
      "conv",
      "converge",
      "data",
      "fuzz",
      "gamma",
      "hey",
      "heywood",
      "m",
      "maxiter",
      "method",
      "n",
      "nfact",
      "nfactors",
      "nobs",
      "nopmaxnorm",
      "nopromaxnorm",
      "norm",
      "nthreads",
      "power",
      "pre",
      "prerotate",
      "priors",
      "r",
      "random",
      "rconv",
      "rconverge",
      "re",
      "refstruct",
      "reorder",
      "riter",
      "rotate",
      "rs",
      "seed",
      "sing",
      "singular",
      "tau",
      "threads",
      "ultra",
      "ultraheywood",
      "vardef"
    ],
    ENTROPY: [
      "collin",
      "converge",
      "covbest",
      "covout",
      "data",
      "dual",
      "gce",
      "gcenm",
      "gconv",
      "gme",
      "gmed",
      "gmenm",
      "itprint",
      "itsur",
      "markov",
      "maxiter",
      "maxsubiter",
      "method",
      "noprint",
      "out",
      "outcov",
      "outest",
      "outl",
      "outp",
      "outs",
      "outsused",
      "pdata",
      "plots",
      "primal",
      "pure",
      "sdata",
      "sur",
      "tech",
      "technique",
      "vardef"
    ],
    ERCOMPSTORE: [
      "documentidtype",
      "exclusionregresslimit",
      "preservedoccase",
      "recordidtype"
    ],
    ERQUERY: [
      "documenttable",
      "documenttypes",
      "entitytypes",
      "level",
      "nthreads",
      "outdocumentlinks"
    ],
    ERUPSERT: [
      "commitmethod",
      "documentid",
      "documentlinks",
      "nthreads",
      "outexcludedcompounds",
      "pagecachelimit",
      "recordid",
      "version"
    ],
    ESM: [
      "back",
      "data",
      "lead",
      "maxerror",
      "nooutall",
      "out",
      "outest",
      "outfor",
      "outprocinfo",
      "outstat",
      "outsum",
      "plot",
      "print",
      "printdetails",
      "seasonality",
      "sortnames",
      "startsum"
    ],
    EXPAND: [
      "align",
      "data",
      "extrapolate",
      "factor",
      "from",
      "observed",
      "out",
      "outest",
      "plots",
      "to"
    ],
    EXPORT: [
      "data",
      "dbms",
      "file",
      "label",
      "outfile",
      "outtable",
      "replace",
      "table"
    ],
    FACTEX: [
      "namelen",
      "nocheck",
      "seconds",
      "time"
    ],
    FACTMAC: [
      "applyroworder",
      "data",
      "learnstep",
      "maxiter",
      "nfactors",
      "nonnegative",
      "noprint",
      "nthreads",
      "outmodel",
      "seed"
    ],
    FACTOR: [
      "all",
      "alpha",
      "ci",
      "conv",
      "converge",
      "corr",
      "cov",
      "covariance",
      "cover",
      "data",
      "eigenvectors",
      "ev",
      "flag",
      "fuzz",
      "gamma",
      "hey",
      "heywood",
      "hkp",
      "hkpower",
      "m",
      "maxiter",
      "method",
      "min",
      "mineigen",
      "msa",
      "n",
      "nfact",
      "nfactors",
      "nobs",
      "nocorr",
      "noint",
      "noprint",
      "nopromaxnorm",
      "norm",
      "nplot",
      "nplots",
      "out",
      "outstat",
      "p",
      "parprefix",
      "percent",
      "plot",
      "plotref",
      "plots",
      "power",
      "pre",
      "prefix",
      "preplot",
      "prerotate",
      "print",
      "priors",
      "proportion",
      "r",
      "random",
      "rconv",
      "rconverge",
      "re",
      "reorder",
      "res",
      "residuals",
      "riter",
      "rotate",
      "round",
      "score",
      "scree",
      "se",
      "simple",
      "sing",
      "singular",
      "stderr",
      "target",
      "tau",
      "ultra",
      "ultraheywood",
      "vardef",
      "weight"
    ],
    FASTCLUS: [
      "bins",
      "cluster",
      "clusterlabel",
      "conv",
      "converge",
      "data",
      "delete",
      "dist",
      "distance",
      "drift",
      "hc",
      "hp",
      "impute",
      "instat",
      "irls",
      "l",
      "least",
      "list",
      "maxc",
      "maxclusters",
      "maxiter",
      "mean",
      "nomiss",
      "noprint",
      "out",
      "outiter",
      "outs",
      "outseed",
      "outstat",
      "r",
      "radius",
      "random",
      "replace",
      "seed",
      "short",
      "strict",
      "summary",
      "vardef"
    ],
    FASTKNN: [
      "data",
      "k",
      "noprint",
      "nthreads",
      "outdist",
      "parallelization",
      "query",
      "threshdist"
    ],
    FCMP: [
      "data",
      "encrypt",
      "flow",
      "getcascmplib",
      "getcascmpopt",
      "getcmplib",
      "getcmpopt",
      "hide",
      "inlib",
      "library",
      "list",
      "listall",
      "listcode",
      "listfuncs",
      "listprog",
      "listsource",
      "out",
      "outfile",
      "outitemstore",
      "outlib",
      "print",
      "setcascmplib",
      "setcascmpopt",
      "setcmplib",
      "setcmpopt",
      "trace"
    ],
    FEDSQL: [
      "_method",
      "_postoptplan",
      "ansimode",
      "autocommit",
      "cntl",
      "errorstop",
      "exec",
      "label",
      "libnames",
      "libs",
      "memsize",
      "noautocommit",
      "noerrorstop",
      "noexec",
      "nolabel",
      "noprint",
      "number",
      "sessref",
      "sessuuid",
      "stimer",
      "xcode"
    ],
    FISM: [
      "data",
      "items",
      "nfis_range",
      "pctsup",
      "pctsupport",
      "sup_pct",
      "suppct",
      "support"
    ],
    FITTEDQNET: [
      "data",
      "deterministic",
      "inmodel",
      "logfreq",
      "seed",
      "usegpu"
    ],
    FMM: [
      "absconv",
      "absfconv",
      "absftol",
      "absgconv",
      "absgtol",
      "abstol",
      "cinfo",
      "compinfo",
      "componentinfo",
      "corr",
      "cov",
      "covi",
      "criterion",
      "data",
      "exclude",
      "exclusion",
      "fconv",
      "fitdetails",
      "ftol",
      "gconv",
      "gtol",
      "hessian",
      "invalidlogl",
      "itdetails",
      "maxfu",
      "maxfunc",
      "maxit",
      "maxiter",
      "maxtime",
      "membership",
      "minit",
      "miniter",
      "namelen",
      "nocenter",
      "noclprint",
      "noitprint",
      "noprint",
      "order",
      "parmstyle",
      "partial",
      "plots",
      "seed",
      "singchol",
      "singres",
      "singular",
      "tech",
      "technique"
    ],
    FMTC2ITM: [],
    FONTREG: [
      "mode",
      "msglevel",
      "noupdate",
      "usesashelp"
    ],
    FOREST: [
      "applyroworder",
      "assignmissing",
      "binmethod",
      "bootstrap",
      "data",
      "inbagfraction",
      "inmodel",
      "interactionimp",
      "isolation",
      "leafsize",
      "loh",
      "m",
      "maxbranch",
      "maxdepth",
      "minleafsize",
      "minuseinsearch",
      "nbins",
      "nomsearch",
      "noprint",
      "nthreads",
      "ntrees",
      "numbin",
      "outmodel",
      "printtarget",
      "rbaimp",
      "seed",
      "vars_to_try",
      "vii",
      "vote"
    ],
    FORMAT: [
      "casfmtlib",
      "cntlin",
      "cntlout",
      "fmtlib",
      "lib",
      "library",
      "locale",
      "maxlablen",
      "maxselen",
      "noreplace",
      "page"
    ],
    FREQ: [
      "compress",
      "data",
      "formchar",
      "nlevels",
      "noprint",
      "order",
      "page"
    ],
    FREQTAB: [
      "compress",
      "data",
      "formchar",
      "missing",
      "missprint",
      "nlevels",
      "noprint",
      "order",
      "page"
    ],
    G3D: [
      "anno",
      "annotate",
      "data",
      "gout"
    ],
    G3GRID: [
      "data",
      "out",
      "outtri"
    ],
    GA: [
      "data",
      "firstgen",
      "lastgen",
      "library",
      "matrix",
      "maxiter",
      "novalidatewarning",
      "seed"
    ],
    GAM: [
      "data",
      "desc",
      "descending",
      "order",
      "plots"
    ],
    GAMMOD: [
      "alpha",
      "data",
      "itdetails",
      "noclprint",
      "noprint",
      "plikeoptions",
      "plots",
      "seed",
      "singchol",
      "singular",
      "smoothoptions"
    ],
    GAMPL: [
      "absconv",
      "absfconv",
      "absftol",
      "absgconv",
      "absgtol",
      "abstol",
      "alpha",
      "data",
      "fconv",
      "fmtlibxml",
      "ftol",
      "gconv",
      "gtol",
      "itdetails",
      "maxfu",
      "maxfunc",
      "maxit",
      "maxiter",
      "maxtime",
      "minit",
      "miniter",
      "namelen",
      "noclprint",
      "noprint",
      "plikeoptions",
      "plots",
      "seed",
      "singchol",
      "singsweep",
      "singular",
      "smoothoptions",
      "tech",
      "technique"
    ],
    GAMSELECT: [
      "data",
      "itdetails",
      "noclprint",
      "plots"
    ],
    GANNO: [
      "anno",
      "annotate",
      "datasys",
      "des",
      "description",
      "gout",
      "imagemap",
      "name"
    ],
    GANTT: [
      "anno",
      "annotate",
      "caledata",
      "calendar",
      "data",
      "fs",
      "fullscreen",
      "gout",
      "graphics",
      "holidata",
      "imagemap",
      "labdata",
      "label",
      "labeldata",
      "labmaxint",
      "lineprinter",
      "lmi",
      "lp",
      "m",
      "maxdec",
      "precdata",
      "s",
      "split",
      "workdata",
      "workday"
    ],
    GATEWAY: [
      "code_file",
      "lang",
      "nthreads",
      "single"
    ],
    GBARLINE: [
      "anno",
      "annotate",
      "data",
      "imagemap",
      "uniformaxes"
    ],
    GCHART: [
      "anno",
      "annotate",
      "data",
      "gout",
      "imagemap"
    ],
    GCONTOUR: [
      "anno",
      "annotate",
      "data",
      "gout",
      "incomplete"
    ],
    GDEVICE: [
      "browse",
      "c",
      "cat",
      "catalog",
      "nofs"
    ],
    GEE: [
      "data",
      "desc",
      "descend",
      "descending",
      "namelen",
      "plots"
    ],
    GENMOD: [
      "data",
      "desc",
      "descend",
      "descending",
      "namelen",
      "order",
      "plots",
      "rorder"
    ],
    GENSELECT: [
      "absconv",
      "absfconv",
      "absftol",
      "absgconv",
      "absgtol",
      "abstol",
      "absxconv",
      "absxtol",
      "alpha",
      "corrb",
      "covb",
      "data",
      "fconv",
      "fconv2",
      "ftol",
      "ftol2",
      "gconv",
      "gconv2",
      "gtol",
      "gtol2",
      "ithist",
      "lassorho",
      "lassosteps",
      "lassotol",
      "maxfu",
      "maxfunc",
      "maxit",
      "maxiter",
      "maxoptbatch",
      "maxtime",
      "minit",
      "miniter",
      "nocheck",
      "noclprint",
      "normalize",
      "nostderr",
      "pagesize",
      "partfit",
      "stb",
      "tech",
      "technique",
      "xconv",
      "xtol"
    ],
    GEOCODE: [
      "addresscityvar",
      "addresscountryvar",
      "addressplus4var",
      "addressstatevar",
      "addressvar",
      "addresszipvar",
      "attributevar",
      "beginrangevar",
      "data",
      "dir",
      "direct",
      "direction",
      "endrangevar",
      "lookup",
      "lookupcity",
      "lookupcityvar",
      "lookupcountryvar",
      "lookupkeyvar",
      "lookuplatvar",
      "lookuplongvar",
      "lookupplus4var",
      "lookupstatevar",
      "lookupstreet",
      "lookupvar",
      "lookupxvar",
      "lookupyvar",
      "lookupzipvar",
      "method",
      "nocity",
      "nostimer",
      "nozip",
      "out",
      "rangedata",
      "rangedecimal",
      "rangekeyvar",
      "state",
      "type"
    ],
    GFONT: [
      "b",
      "baseline",
      "c",
      "capline",
      "charspacetype",
      "codelen",
      "csp",
      "ct",
      "ctext",
      "data",
      "f",
      "filled",
      "gout",
      "h",
      "height",
      "hex",
      "kern",
      "kerndata",
      "mwidth",
      "n",
      "name",
      "nb",
      "nd",
      "nobuild",
      "nodisplay",
      "nohex",
      "nokeymap",
      "noroman",
      "noromhex",
      "nr",
      "r",
      "rc",
      "refcol",
      "reflines",
      "resol",
      "rf",
      "rh",
      "romcol",
      "romfont",
      "romhex",
      "romht",
      "showall",
      "showroman",
      "space",
      "spacedata",
      "sr",
      "u",
      "uniform"
    ],
    GINSIDE: [
      "data",
      "dmv",
      "dropmapvars",
      "includeborder",
      "insideonly",
      "keepmapvars",
      "kmv",
      "map",
      "out"
    ],
    GKPI: [
      "mode"
    ],
    GLIMMIX: [
      "abspconv",
      "asycorr",
      "asycov",
      "chol",
      "cholesky",
      "data",
      "empirical",
      "exphessian",
      "fdigits",
      "gradient",
      "hess",
      "hessian",
      "ic",
      "infocrit",
      "initglm",
      "inititer",
      "itdetails",
      "list",
      "maxlmmupdate",
      "maxopt",
      "method",
      "namelen",
      "nobound",
      "nobsdetail",
      "noclprint",
      "nofit",
      "noinitglm",
      "noitprint",
      "noprofile",
      "noreml",
      "oddsratio",
      "or",
      "order",
      "outdesign",
      "pconv",
      "plots",
      "profile",
      "scoremod",
      "scoring",
      "singchol",
      "singres",
      "singular",
      "startglm",
      "subgrad",
      "subgradient"
    ],
    GLM: [
      "alpha",
      "data",
      "manova",
      "multipass",
      "namelen",
      "noprint",
      "order",
      "outstat",
      "plots"
    ],
    GLMMOD: [
      "data",
      "namelen",
      "noprint",
      "order",
      "outdesign",
      "outparm",
      "prefix",
      "zerobased"
    ],
    GLMPOWER: [
      "data",
      "order",
      "plotonly"
    ],
    GLMSELECT: [
      "data",
      "maxmacro",
      "namelen",
      "noprint",
      "outdesign",
      "parmlabelstyle",
      "plots",
      "seed",
      "testdata",
      "valdata"
    ],
    GMAP: [
      "all",
      "anno",
      "annotate",
      "data",
      "density",
      "gout",
      "h",
      "hi",
      "imagemap",
      "l",
      "latlon",
      "latlong",
      "m",
      "map",
      "med",
      "res",
      "resolution",
      "stretch",
      "uniform"
    ],
    GMM: [
      "alpha",
      "clustercovout",
      "clustersumout",
      "data",
      "inference",
      "maxclusters",
      "nthreads",
      "seed"
    ],
    GOPTIONS: [
      "a",
      "axis",
      "centimeters",
      "cm",
      "f",
      "footnote",
      "l",
      "legend",
      "n",
      "nolist",
      "nolog",
      "option",
      "p",
      "pattern",
      "s",
      "short",
      "symbol",
      "t",
      "title"
    ],
    GPCLASS: [
      "data",
      "id",
      "link",
      "nthreads",
      "seed",
      "testdata"
    ],
    GPLOT: [
      "anno",
      "annotate",
      "data",
      "gout",
      "imagemap",
      "uniform"
    ],
    GPREG: [
      "applyroworder",
      "data",
      "fixinducingpoints",
      "ninducingpoints",
      "nthreads",
      "outinducingpoints",
      "outvariationalcov",
      "seed"
    ],
    GPROJECT: [
      "asis",
      "data",
      "dateline",
      "deg",
      "degrees",
      "dupok",
      "east",
      "eastlong",
      "from",
      "latlon",
      "latlong",
      "latmax",
      "latmin",
      "longmax",
      "longmin",
      "meridian",
      "noasis",
      "nodateline",
      "nodeg",
      "nodup",
      "noparmin",
      "out",
      "paradiv",
      "paralel1",
      "paralel2",
      "parallel1",
      "parallel2",
      "parmentry",
      "parmin",
      "parmout",
      "pentry",
      "pin",
      "polelat",
      "polelong",
      "pout",
      "project",
      "radians",
      "to",
      "west",
      "westlong"
    ],
    GRADAR: [
      "anno",
      "annotate",
      "data",
      "gout"
    ],
    GRADBOOST: [
      "addtrees",
      "applyroworder",
      "assignmissing",
      "binmethod",
      "data",
      "distribution",
      "earlystop",
      "inmodel",
      "interactionimp",
      "l1",
      "l2",
      "lasso",
      "leafsize",
      "learningrate",
      "m",
      "maxbranch",
      "maxdepth",
      "minleafsize",
      "minuseinsearch",
      "nbins",
      "nomsearch",
      "noprint",
      "nthreads",
      "ntrees",
      "numbin",
      "offset",
      "outmodel",
      "printtarget",
      "rbaimp",
      "ridge",
      "samplingrate",
      "seed",
      "vars_to_try",
      "vii"
    ],
    GREDUCE: [
      "data",
      "e1",
      "e2",
      "e3",
      "e4",
      "e5",
      "latlon",
      "latlong",
      "n1",
      "n2",
      "n3",
      "n4",
      "n5",
      "noclean",
      "noretry",
      "out"
    ],
    GREMOVE: [
      "data",
      "dropv",
      "dropvars",
      "fuzz",
      "nc",
      "nodecycle",
      "out"
    ],
    GREPLAY: [
      "byline",
      "cc",
      "cmap",
      "fs",
      "gout",
      "igout",
      "imagemap",
      "nobyline",
      "nofs",
      "presentatation",
      "tc",
      "template"
    ],
    GROOVY: [
      "classpath",
      "path",
      "sasjar"
    ],
    GSLIDE: [
      "annotate",
      "border",
      "cf",
      "cframe",
      "des",
      "description",
      "frame",
      "gout",
      "if",
      "iframe",
      "imagemap",
      "imagestyle",
      "lf",
      "lframe",
      "name",
      "wf",
      "wframe"
    ],
    GTILE: [
      "data"
    ],
    GVARCLUS: [
      "data",
      "exact",
      "maxiter",
      "maxiters",
      "maxmember",
      "maxmembers",
      "maxstep",
      "maxsteps",
      "mincluster",
      "minclusters",
      "outcp",
      "outedge",
      "outtree",
      "outvert",
      "rho",
      "select",
      "stop",
      "tol",
      "tolerance"
    ],
    HADOOP: [
      "maxwait",
      "password",
      "username",
      "verbose",
      "webhdfsurl"
    ],
    HMM: [
      "data",
      "labelswitch",
      "outstat",
      "seed"
    ],
    HP4SCORE: [
      "data"
    ],
    HPBIN: [
      "bins_meta",
      "bucket",
      "computehist",
      "computequantile",
      "computestats",
      "data",
      "noprint",
      "numbin",
      "output",
      "pseudo_quantile",
      "winsor",
      "winsorrate",
      "woe",
      "woeadjust"
    ],
    HPCANDISC: [
      "all",
      "anova",
      "bcorr",
      "bcov",
      "bsscp",
      "data",
      "distance",
      "mahalanobis",
      "ncan",
      "noprint",
      "out",
      "outstat",
      "pcorr",
      "pcov",
      "prefix",
      "psscp",
      "short",
      "simple",
      "singular",
      "stdmean",
      "tcorr",
      "tcov",
      "tsscp",
      "wcorr",
      "wcov",
      "wsscp"
    ],
    HPCDM: [
      "adjsev",
      "adjustedseverity",
      "countstore",
      "data",
      "maxcount",
      "maxcountdraw",
      "noprint",
      "nperturb",
      "nperturbedsamples",
      "nrep",
      "nreplicates",
      "pctldef",
      "plots",
      "print",
      "seed",
      "severityest",
      "severitystore",
      "sevstore",
      "vardef"
    ],
    HPCLUS: [
      "clusters",
      "data",
      "distance",
      "initialize",
      "maxiter",
      "outstat",
      "seed",
      "stopcriterion"
    ],
    HPCORR: [
      "best",
      "cov",
      "cssp",
      "data",
      "exclnpwgt",
      "exclnpwgts",
      "nocorr",
      "nomiss",
      "noprint",
      "noprob",
      "nosimple",
      "out",
      "outp",
      "plots",
      "rank",
      "sscp",
      "vardef"
    ],
    HPCOUNTREG: [
      "absconv",
      "absfconv",
      "absftol",
      "absgconv",
      "absgtol",
      "abstol",
      "absxconv",
      "absxtol",
      "all",
      "corrb",
      "covb",
      "covest",
      "covout",
      "dampstep",
      "data",
      "ds",
      "fconv",
      "fconv2",
      "fsize",
      "ftol",
      "ftol2",
      "gconv",
      "gtol",
      "hescal",
      "hs",
      "inhessian",
      "instep",
      "itprint",
      "linesearch",
      "lis",
      "lsp",
      "lsprecision",
      "maxfu",
      "maxfunc",
      "maxit",
      "maxiter",
      "maxstep",
      "maxtime",
      "method",
      "minit",
      "miniter",
      "noprint",
      "om",
      "omethod",
      "outest",
      "pall",
      "phis",
      "phistory",
      "phistparms",
      "pin",
      "pinit",
      "printall",
      "pshort",
      "psummary",
      "radius",
      "rest",
      "restart",
      "salpha",
      "sm",
      "smethod",
      "socket",
      "sp",
      "sprecision",
      "tech",
      "technique",
      "update",
      "xconv",
      "xsize",
      "xtol"
    ],
    HPDECIDE: [
      "data",
      "out",
      "outfit",
      "role"
    ],
    HPDMDB: [
      "classout",
      "data",
      "dmdbcat",
      "maxlevel",
      "print",
      "specialmissing",
      "vardef",
      "varout"
    ],
    HPDS2: [
      "data",
      "in",
      "out",
      "output"
    ],
    HPEXPORT: [
      "env",
      "project"
    ],
    HPF: [
      "back",
      "data",
      "lead",
      "maxerror",
      "nooutall",
      "out",
      "outest",
      "outfor",
      "outprocinfo",
      "outseason",
      "outstat",
      "outsum",
      "outtrend",
      "plot",
      "print",
      "printdetails",
      "seasonality",
      "sortnames",
      "startsum"
    ],
    HPFARIMASPEC: [
      "label",
      "modelrep",
      "modelrepository",
      "name",
      "rep",
      "repository",
      "speclabel",
      "specname"
    ],
    HPFDIAGNOSE: [
      "alpha",
      "back",
      "basename",
      "criterion",
      "data",
      "delayevent",
      "delayinput",
      "entrypct",
      "errorcontrol",
      "eventby",
      "exceptions",
      "holdout",
      "holdoutpct",
      "inest",
      "inevent",
      "inputmissingpct",
      "inselectname",
      "minobs",
      "modelrep",
      "modelrepository",
      "nodiagnose",
      "noinestopts",
      "outest",
      "outoutlier",
      "outprocinfo",
      "prefilter",
      "print",
      "rep",
      "repository",
      "retainchoose",
      "seasonality",
      "selectbase",
      "selectevent",
      "selectinput",
      "siglevel",
      "specbase",
      "testinput"
    ],
    HPFENGINE: [
      "back",
      "data",
      "errorcontrol",
      "exceptions",
      "globalselection",
      "ignorechoose",
      "inest",
      "inevent",
      "lead",
      "modelrep",
      "modelrepository",
      "out",
      "outcomponent",
      "outest",
      "outfor",
      "outindep",
      "outmodelinfo",
      "outprocinfo",
      "outstat",
      "outstatselect",
      "plot",
      "print",
      "printdetails",
      "rep",
      "repository",
      "scorerepository",
      "seasonality",
      "sortnames",
      "task"
    ],
    HPFESMSPEC: [
      "label",
      "modelrep",
      "modelrepository",
      "name",
      "rep",
      "repository",
      "speclabel",
      "specname"
    ],
    HPFEVENTS: [
      "data",
      "lead",
      "maxerror",
      "sortnames"
    ],
    HPFEXMSPEC: [
      "label",
      "modelrep",
      "modelrepository",
      "name",
      "rep",
      "repository",
      "speclabel",
      "specname"
    ],
    HPFIDMSPEC: [
      "label",
      "modelrep",
      "modelrepository",
      "name",
      "rep",
      "repository",
      "speclabel",
      "specname"
    ],
    HPFMM: [
      "absconv",
      "absfconv",
      "absftol",
      "absgconv",
      "absgtol",
      "abstol",
      "cinfo",
      "compinfo",
      "componentinfo",
      "corr",
      "cov",
      "covi",
      "criterion",
      "data",
      "exclude",
      "exclusion",
      "fconv",
      "fitdetails",
      "ftol",
      "gconv",
      "gtol",
      "hessian",
      "invalidlogl",
      "itdetails",
      "maxfu",
      "maxfunc",
      "maxit",
      "maxiter",
      "maxtime",
      "membership",
      "minit",
      "miniter",
      "namelen",
      "nocenter",
      "noclprint",
      "noitprint",
      "noprint",
      "order",
      "parmstyle",
      "partial",
      "plots",
      "seed",
      "singchol",
      "singres",
      "singular",
      "tech",
      "technique"
    ],
    HPFOREST: [
      "alpha",
      "balance",
      "catbins",
      "data",
      "exhaustive",
      "gridclasssize",
      "gridcopy",
      "inbagfraction",
      "inbagn",
      "intervalbins",
      "leaffraction",
      "leafsize",
      "maxdepth",
      "maxtrees",
      "mincatsize",
      "minuseinsearch",
      "missing",
      "nodesize",
      "preselect",
      "prunefraction",
      "prunethreshold",
      "scoreprole",
      "seed",
      "skip_seq_rows",
      "splitsize",
      "vars_to_try"
    ],
    HPFRECON: [
      "aggdata",
      "aggregate",
      "alpha",
      "clmethod",
      "constraint",
      "direction",
      "disaggdata",
      "disaggregation",
      "errortrace",
      "forceconstraint",
      "ignoremissf",
      "lockzero",
      "maxiter",
      "outfor",
      "outinfeasible",
      "outprocinfo",
      "predictonly",
      "recdiff",
      "sign",
      "stddifbd",
      "stdmethod",
      "weighted"
    ],
    HPFSELECT: [
      "inselectname",
      "label",
      "modelrep",
      "modelrepository",
      "name",
      "rep",
      "repository",
      "selectlabel",
      "selectname",
      "validate"
    ],
    HPFTEMPRECON: [
      "accdata",
      "benchaccumulation",
      "benchcons",
      "benchdata",
      "benchdiff",
      "bias",
      "biascorrection",
      "data",
      "exp",
      "maxiter",
      "outfor",
      "outprocinfo",
      "outstat",
      "predictonly",
      "scaleexp",
      "sign",
      "smooth"
    ],
    HPFUCMSPEC: [
      "label",
      "modelrep",
      "modelrepository",
      "name",
      "rep",
      "repository",
      "speclabel",
      "specname"
    ],
    HPGENSELECT: [
      "absconv",
      "absfconv",
      "absftol",
      "absgconv",
      "absgtol",
      "abstol",
      "alpha",
      "corr",
      "cov",
      "data",
      "fconv",
      "fmtlibxml",
      "ftol",
      "gconv",
      "gtol",
      "itdetails",
      "itselect",
      "maxfu",
      "maxfunc",
      "maxit",
      "maxiter",
      "maxtime",
      "minit",
      "miniter",
      "namelen",
      "noclprint",
      "noprint",
      "normalize",
      "nostderr",
      "om",
      "omethod",
      "singchol",
      "singsweep",
      "singular",
      "tech",
      "technique"
    ],
    HPIMPUTE: [
      "data",
      "dmdbcat",
      "out"
    ],
    HPLMIXED: [
      "absconv",
      "absfconv",
      "absgconv",
      "blup",
      "data",
      "fconv",
      "gconv",
      "maxclprint",
      "maxfunc",
      "maxiter",
      "maxtime",
      "method",
      "miniter",
      "namelen",
      "noclprint",
      "singchol",
      "singsweep",
      "singular",
      "technique",
      "xconv"
    ],
    HPLOGISTIC: [
      "absconv",
      "absfconv",
      "absftol",
      "absgconv",
      "absgtol",
      "abstol",
      "alpha",
      "data",
      "fconv",
      "fmtlibxml",
      "ftol",
      "gconv",
      "gtol",
      "itdetails",
      "itselect",
      "maxfu",
      "maxfunc",
      "maxit",
      "maxiter",
      "maxtime",
      "minit",
      "miniter",
      "namelen",
      "noclprint",
      "noitprint",
      "noprint",
      "normalize",
      "nostderr",
      "singchol",
      "singsweep",
      "singular",
      "tech",
      "technique"
    ],
    HPMIXED: [
      "data",
      "ic",
      "infocrit",
      "itdetails",
      "maxclprint",
      "method",
      "mmeq",
      "namelen",
      "noclprint",
      "nofit",
      "noinfo",
      "noitprint",
      "noprint",
      "noprofile",
      "order",
      "singchol",
      "singres",
      "singular"
    ],
    HPNEURAL: [
      "data",
      "distr",
      "noprint"
    ],
    HPNLMOD: [
      "absconv",
      "absfconv",
      "absftol",
      "absgconv",
      "absgtol",
      "abstol",
      "alpha",
      "corr",
      "cov",
      "data",
      "df",
      "ecorr",
      "ecov",
      "fconv",
      "fmtlibxml",
      "ftol",
      "gconv",
      "gtol",
      "maxfu",
      "maxfunc",
      "maxit",
      "maxiter",
      "maxtime",
      "minit",
      "miniter",
      "noitprint",
      "noprint",
      "out",
      "singular",
      "tech",
      "technique",
      "xmlformat"
    ],
    HPPANEL: [
      "corrb",
      "corrout",
      "covb",
      "covout",
      "data",
      "noprint",
      "outcorr",
      "outcov",
      "outest"
    ],
    HPPLS: [
      "censcale",
      "cvtest",
      "data",
      "details",
      "method",
      "missing",
      "namelen",
      "nfac",
      "nocenter",
      "noclprint",
      "nocvstdize",
      "noprint",
      "noscale",
      "varss"
    ],
    HPPRINCOMP: [
      "cov",
      "covariance",
      "data",
      "method",
      "n",
      "noint",
      "noprint",
      "out",
      "outstat",
      "parprefix",
      "pprefix",
      "prefix",
      "rprefix",
      "sing",
      "singular",
      "standard",
      "std",
      "vardef"
    ],
    HPQLIM: [
      "absconv",
      "absfconv",
      "absftol",
      "absgconv",
      "absgtol",
      "abstol",
      "absxconv",
      "absxtol",
      "corrb",
      "corrout",
      "covb",
      "covest",
      "covout",
      "data",
      "fconv",
      "ftol",
      "gconv",
      "gtol",
      "itprint",
      "maxfu",
      "maxfunc",
      "maxit",
      "maxiter",
      "maxtime",
      "method",
      "noprint",
      "outest",
      "printall"
    ],
    HPQUANTSELECT: [
      "data",
      "maxmacro",
      "nprint",
      "outdesign",
      "plots",
      "seed",
      "testdata",
      "valdata"
    ],
    HPREDUCE: [
      "corr",
      "cov",
      "data",
      "fmtlibxml",
      "namelen",
      "noclprint",
      "noprint",
      "nosumprint",
      "outcp",
      "sscp",
      "tech",
      "technique",
      "timeprint"
    ],
    HPREG: [
      "alpha",
      "data",
      "fmtlibxml",
      "namelen",
      "noclprint",
      "noprint",
      "seed"
    ],
    HPSAMPLE: [
      "data",
      "nonorm",
      "out",
      "partition",
      "sampobs",
      "samppct",
      "seed"
    ],
    HPSEVERITY: [
      "covout",
      "crit",
      "criteria",
      "criterion",
      "data",
      "edf",
      "edfalpha",
      "empiricalcdf",
      "inest",
      "initsample",
      "instore",
      "namelen",
      "noclprint",
      "noprint",
      "objective",
      "outcdf",
      "outest",
      "outmodelinfo",
      "outstat",
      "outstore",
      "plots",
      "print",
      "vardef"
    ],
    HPSPLIT: [
      "assignmissing",
      "cvcc",
      "cvcostcomplexity",
      "cvmethod",
      "cvmodelfit",
      "data",
      "intervalbins",
      "levthresh1",
      "levthresh2",
      "maxbranch",
      "maxdepth",
      "mincatsize",
      "minleafsize",
      "minvariance",
      "nodes",
      "noprint",
      "nsurrogates",
      "plots",
      "seed",
      "splitonce"
    ],
    HPSUMMARY: [
      "alltypes",
      "allways",
      "alpha",
      "chartype",
      "css",
      "cv",
      "data",
      "exclnpwgt",
      "exclnpwgts",
      "kurt",
      "kurtosis",
      "lclm",
      "max",
      "mean",
      "median",
      "min",
      "missing",
      "mode",
      "n",
      "nmiss",
      "p1",
      "p10",
      "p25",
      "p5",
      "p50",
      "p75",
      "p90",
      "p95",
      "p99",
      "pctldef",
      "probt",
      "prt",
      "q1",
      "q3",
      "qmarkers",
      "qmethod",
      "qntldef",
      "qrange",
      "range",
      "skew",
      "skewness",
      "std",
      "stddev",
      "stderr",
      "sum",
      "sumwgt",
      "t",
      "uclm",
      "uss",
      "var",
      "vardef"
    ],
    HTTP: [
      "auth_any",
      "auth_basic",
      "auth_negotiate",
      "auth_none",
      "clear_cache",
      "clear_conn_cache",
      "clear_cookies",
      "ct",
      "expect_100_continue",
      "followloc",
      "headerin",
      "headerout",
      "headerout_overwrite",
      "in",
      "maxredirects",
      "method",
      "no_conn_cache",
      "no_cookies",
      "nofollowloc",
      "oauth_bearer",
      "out",
      "password",
      "proxy_auth_basic",
      "proxy_auth_negotiate",
      "proxyhost",
      "proxypassword",
      "proxyport",
      "proxyusername",
      "query",
      "timeout",
      "url",
      "username",
      "webpassword",
      "webusername"
    ],
    HYPERTUNE: [
      "absfconv",
      "algorithm",
      "cachein",
      "cachemax",
      "cacheout",
      "cachetol",
      "feastol",
      "firstgen",
      "lastgen",
      "logfreq",
      "loglevel",
      "maxfunc",
      "maxiter",
      "maxtime",
      "nabsfconv",
      "nglobal",
      "nlocal",
      "nparallel",
      "paretomax",
      "popsize",
      "primalin",
      "primalout",
      "printlevel",
      "seed"
    ],
    ICA: [
      "data",
      "eigenthreshold",
      "eigthresh",
      "gfunc",
      "gfunction",
      "method",
      "n",
      "nocenter",
      "noscale",
      "prefix",
      "seed",
      "whiteprefix",
      "wprefix"
    ],
    ICLIFETEST: [
      "alpha",
      "alphaqt",
      "atrisk",
      "boot",
      "bootstrap",
      "conftype",
      "data",
      "im",
      "impute",
      "ithistory",
      "maxit",
      "maxiter",
      "maxtime",
      "method",
      "missing",
      "noprint",
      "nosummary",
      "outs",
      "outsurv",
      "plots",
      "showti",
      "singular",
      "tollike"
    ],
    ICPHREG: [
      "alpha",
      "data",
      "epsilon",
      "ithistory",
      "namelen",
      "nloptions",
      "noprint",
      "nothreads",
      "nthreads",
      "plots",
      "singular",
      "threads"
    ],
    IML: [
      "symsize",
      "worksize"
    ],
    IMPORT: [
      "datafile",
      "dbms",
      "file",
      "out",
      "replace",
      "sas",
      "serverauthdomain",
      "table"
    ],
    INBREED: [
      "average",
      "covar",
      "data",
      "ind",
      "indl",
      "init",
      "matrix",
      "matrixl",
      "noprint",
      "outcov"
    ],
    IRP: [
      "algorithm",
      "data",
      "dist",
      "maxiter",
      "maxmessages",
      "method",
      "out"
    ],
    IRT: [
      "absfconv",
      "absftol",
      "absgconv",
      "absgtol",
      "abspconv",
      "absptol",
      "data",
      "desc",
      "descending",
      "fconv",
      "ftol",
      "gconv",
      "gtol",
      "inmodel",
      "itemfit",
      "itemstat",
      "link",
      "maxfu",
      "maxfunc",
      "maxit",
      "maxiter",
      "maxmit",
      "maxmiter",
      "nfact",
      "nfactor",
      "noad",
      "noitprint",
      "noprint",
      "omethod",
      "out",
      "outmodel",
      "pinitial",
      "plots",
      "polychoric",
      "qpoints",
      "r",
      "rconv",
      "rconverge",
      "resfunc",
      "riter",
      "rorder",
      "rotate",
      "scoremethod",
      "tech",
      "technique"
    ],
    JAVAINFO: [
      "all",
      "classpaths",
      "help",
      "jreoptions",
      "os",
      "version"
    ],
    JSON: [
      "fmtchar",
      "fmtcharacter",
      "fmtdatetime",
      "fmtdt",
      "fmtnum",
      "fmtnumeric",
      "keys",
      "nofmtchar",
      "nofmtcharacter",
      "nofmtdatetime",
      "nofmtdt",
      "nofmtnum",
      "nofmtnumeric",
      "nokeys",
      "nopretty",
      "nosastags",
      "noscan",
      "notrimblanks",
      "out",
      "pretty",
      "sastags",
      "scan",
      "trimblanks"
    ],
    KCLUS: [
      "data",
      "distance",
      "distancenom",
      "impute",
      "imputenom",
      "init",
      "maxclusters",
      "maxiter",
      "noc",
      "nthreads",
      "outstat",
      "seed",
      "standardize",
      "stopcriterion"
    ],
    KDE: [
      "data"
    ],
    KPCA: [
      "center",
      "centroids",
      "data",
      "eigenval",
      "eigenvec",
      "method",
      "nthreads",
      "order",
      "rankthreshold",
      "scale"
    ],
    KRIGE2D: [
      "data",
      "noprint",
      "oute",
      "outest",
      "outn",
      "outnbhd",
      "plots",
      "singularmsg",
      "smsg"
    ],
    LATTICE: [
      "cov",
      "covariance",
      "data"
    ],
    LIFEREG: [
      "covout",
      "data",
      "gout",
      "inest",
      "namelen",
      "noprint",
      "order",
      "outest",
      "plots",
      "xdata"
    ],
    LIFETEST: [
      "aalen",
      "alpha",
      "alphaqt",
      "atrisk",
      "bandmax",
      "bandmaxtime",
      "bandmin",
      "bandmintime",
      "cifvar",
      "confband",
      "conftype",
      "data",
      "error",
      "intervals",
      "maxtime",
      "method",
      "missing",
      "nelson",
      "ninterval",
      "noleft",
      "noprint",
      "notable",
      "outcif",
      "outs",
      "outsurv",
      "outt",
      "outtest",
      "plots",
      "reduceout",
      "singular",
      "stderr",
      "timelim",
      "timelist",
      "width"
    ],
    LMIXED: [
      "data",
      "dmm",
      "dmmethod",
      "maxclprint",
      "method",
      "mmeq",
      "namelen",
      "noclprint",
      "noinfo",
      "noitprint",
      "noprint",
      "noprofile",
      "ranks",
      "simple",
      "singchol",
      "singres",
      "singular",
      "timing"
    ],
    LOAN: [
      "a",
      "amount",
      "amountpct",
      "apct",
      "compound",
      "downpayment",
      "downpaypct",
      "dp",
      "dpct",
      "init",
      "initial",
      "initialpct",
      "initpct",
      "interval",
      "label",
      "life",
      "nop",
      "noprint",
      "nosummaryprint",
      "nosumpr",
      "outsum",
      "p",
      "payment",
      "pnt",
      "pntpct",
      "pointpct",
      "points",
      "prc",
      "prep",
      "prepayments",
      "price",
      "r",
      "rate",
      "round",
      "s",
      "sched",
      "schedule",
      "start"
    ],
    LOCALEDATA: [],
    LOESS: [
      "data",
      "plots"
    ],
    LOGISTIC: [
      "alpha",
      "covout",
      "data",
      "desc",
      "descending",
      "exactonly",
      "exactoptions",
      "inest",
      "inmodel",
      "maxresponselevels",
      "multipass",
      "namelen",
      "nocov",
      "noprint",
      "order",
      "outdesign",
      "outdesignonly",
      "outest",
      "outmodel",
      "plots",
      "rocoptions",
      "rorder",
      "simple",
      "truncate"
    ],
    LOGSELECT: [
      "absconv",
      "absfconv",
      "absftol",
      "absgconv",
      "absgtol",
      "abstol",
      "absxconv",
      "absxtol",
      "alpha",
      "corrb",
      "covb",
      "data",
      "fconv",
      "fconv2",
      "ftol",
      "ftol2",
      "gconv",
      "gconv2",
      "gtol",
      "gtol2",
      "ithist",
      "lassorho",
      "lassosteps",
      "lassotol",
      "maxfu",
      "maxfunc",
      "maxit",
      "maxiter",
      "maxoptbatch",
      "maxtime",
      "minit",
      "miniter",
      "nocheck",
      "noclprint",
      "normalize",
      "nostderr",
      "partfit",
      "stb",
      "tech",
      "technique",
      "xconv",
      "xtol"
    ],
    LUA: [
      "infile",
      "restart",
      "secureluatoken",
      "terminate"
    ],
    MACONTROL: [
      "anno",
      "anno2",
      "annotate",
      "annotate2",
      "data",
      "formchar",
      "gout",
      "history",
      "limits",
      "lineprinter",
      "table"
    ],
    MAPIMPORT: [
      "contents",
      "create_id_",
      "datafile",
      "infile",
      "out"
    ],
    MBANALYSIS: [
      "antecedentlist",
      "conf",
      "consequentlist",
      "data",
      "items",
      "lift",
      "maxbsktsz",
      "minbsktsz",
      "nlhs_range",
      "norm",
      "nrhs_range",
      "pctsup",
      "pctsupport",
      "separator",
      "sup_lift",
      "sup_pct",
      "suppct"
    ],
    MBC: [
      "covstruct",
      "criterion",
      "data",
      "ithist",
      "maxiter",
      "mcriterion",
      "nclusters",
      "nit",
      "noise",
      "seed",
      "singparm",
      "singular",
      "technique",
      "topmodels"
    ],
    MCMC: [
      "accepttol",
      "aclag",
      "alg",
      "autocorlag",
      "binaryjoint",
      "data",
      "diag",
      "diagnostics",
      "dic",
      "discrete",
      "inf",
      "init",
      "jointllike",
      "jointmodel",
      "list",
      "listcode",
      "maxindexprint",
      "maxiprint",
      "maxsubvalueprint",
      "maxsvprint",
      "maxtune",
      "mchist",
      "mchistory",
      "mintune",
      "miss",
      "missing",
      "monitor",
      "nbi",
      "nmc",
      "nologdist",
      "nthin",
      "nthreads",
      "ntu",
      "outpost",
      "plot",
      "plots",
      "propcov",
      "propdist",
      "reobsinfo",
      "scale",
      "seed",
      "simreport",
      "singden",
      "statistics",
      "stats",
      "targaccept",
      "targaccepti",
      "thin",
      "trace",
      "tunewt"
    ],
    MDC: [
      "covout",
      "data",
      "outest"
    ],
    MDS: [
      "alt",
      "alternate",
      "coef",
      "cond",
      "condition",
      "conv",
      "converge",
      "critmin",
      "cutoff",
      "data",
      "dec",
      "decimals",
      "dimension",
      "eps",
      "epsilon",
      "fit",
      "for",
      "formula",
      "gconv",
      "gconverge",
      "in",
      "inav",
      "initial",
      "iter",
      "level",
      "maxiter",
      "mconv",
      "mconverge",
      "mincrit",
      "negative",
      "nonorm",
      "nop",
      "nophist",
      "noprint",
      "noulb",
      "ocoef",
      "oconfig",
      "ocrit",
      "oiter",
      "otrans",
      "out",
      "outfit",
      "outiter",
      "outres",
      "over",
      "pcoef",
      "pconfig",
      "pdata",
      "pfinal",
      "pfit",
      "pfitrow",
      "pinavdata",
      "pineigval",
      "pineigvec",
      "pinin",
      "pinit",
      "piter",
      "plots",
      "ptrans",
      "random",
      "ridge",
      "shape",
      "sim",
      "similar",
      "singular",
      "untie"
    ],
    MDSUMMARY: [
      "data",
      "nthreads",
      "table"
    ],
    MEANS: [
      "alpha",
      "chartype",
      "classdata",
      "clm",
      "completetypes",
      "css",
      "data",
      "descend",
      "descending",
      "descendtypes",
      "exclnpwgt",
      "exclnpwgts",
      "exclusive",
      "fw",
      "idmin",
      "incas",
      "kurt",
      "kurtosis",
      "lclm",
      "max",
      "maxdec",
      "mean",
      "median",
      "min",
      "missing",
      "mode",
      "n",
      "nmiss",
      "nolabel",
      "nonobs",
      "noprint",
      "nothreads",
      "notrap",
      "nway",
      "order",
      "p1",
      "p10",
      "p20",
      "p25",
      "p30",
      "p40",
      "p5",
      "p50",
      "p60",
      "p70",
      "p75",
      "p80",
      "p90",
      "p95",
      "p99",
      "pbt",
      "pctldef",
      "print",
      "printall",
      "printalltypes",
      "printids",
      "printidvars",
      "probt",
      "q1",
      "q3",
      "qmarkers",
      "qmethod",
      "qntldef",
      "qrange",
      "range",
      "skew",
      "skewness",
      "stackods",
      "stackodsoutput",
      "std",
      "stddev",
      "stderr",
      "sum",
      "sumsize",
      "sumwgt",
      "t",
      "threads",
      "uclm",
      "uss",
      "var",
      "vardef"
    ],
    MI: [
      "alpha",
      "data",
      "displaypattern",
      "maximum",
      "minimum",
      "minmaxiter",
      "mu0",
      "nimpute",
      "noprint",
      "out",
      "round",
      "seed",
      "simple",
      "singular",
      "theta0"
    ],
    MIANALYZE: [
      "alpha",
      "bcov",
      "covb",
      "data",
      "edf",
      "mu0",
      "mult",
      "multivariate",
      "parminfo",
      "parms",
      "tcov",
      "theta0",
      "wcov",
      "xpxi"
    ],
    MIGRATE: [
      "bufsize",
      "encoding",
      "in",
      "keepnodupkey",
      "move",
      "out",
      "slibref"
    ],
    MIRP: [
      "arcdata",
      "cv2",
      "demanddata",
      "demandmodel",
      "forecastinterval",
      "horizon",
      "inventorydata",
      "lookuptable",
      "maxcv",
      "maxmessages",
      "message",
      "mincv",
      "networkcnt",
      "nodedata",
      "objective",
      "out",
      "policyparam",
      "replications",
      "singleechelon",
      "system"
    ],
    MIXED: [
      "absolute",
      "alpha",
      "anovaf",
      "asycorr",
      "asycov",
      "cl",
      "convf",
      "convg",
      "convh",
      "covtest",
      "data",
      "dfbw",
      "empirical",
      "ic",
      "info",
      "itdetails",
      "lognote",
      "maxfunc",
      "maxiter",
      "method",
      "mmeq",
      "mmeqsol",
      "namelen",
      "nobound",
      "noclprint",
      "noinfo",
      "noitprint",
      "noprofile",
      "ord",
      "order",
      "plots",
      "ranks",
      "ratio",
      "ridge",
      "scoring",
      "sigiter",
      "update"
    ],
    MKTATTRIBUTION: [
      "data"
    ],
    MODECLUS: [
      "all",
      "am",
      "boundary",
      "casc",
      "cascade",
      "ck",
      "cluster",
      "core",
      "cr",
      "cross",
      "crosslist",
      "data",
      "density",
      "dim",
      "dimension",
      "dk",
      "dock",
      "dr",
      "early",
      "hm",
      "join",
      "k",
      "list",
      "local",
      "m",
      "maxc",
      "maxclusters",
      "met",
      "method",
      "mode",
      "neighbor",
      "noprint",
      "nosummary",
      "out",
      "outc",
      "outclus",
      "outl",
      "outlength",
      "outs",
      "outsum",
      "power",
      "r",
      "short",
      "simple",
      "standard",
      "std",
      "sum",
      "test",
      "thr",
      "threshold",
      "trace"
    ],
    MODEL: [
      "block",
      "data",
      "details",
      "flow",
      "graph",
      "list",
      "listall",
      "listcode",
      "listdep",
      "listder",
      "maxerrors",
      "memoryuse",
      "model",
      "ndec",
      "noprint",
      "nostore",
      "outmodel",
      "outparms",
      "parmsdata",
      "plots",
      "printall",
      "trace",
      "xref"
    ],
    MODELMATRIX: [
      "data"
    ],
    MTLEARN: [
      "data",
      "graphout",
      "graphtable",
      "graphtype",
      "maxiters",
      "modelout",
      "nthreads",
      "regl1",
      "regl2",
      "seed",
      "tolerance"
    ],
    MTS: [
      "cov",
      "mean",
      "noplot"
    ],
    MTSSCORE: [
      "cov",
      "data",
      "mean",
      "model",
      "noplot",
      "noprint",
      "nthreads",
      "scoreinfo",
      "si",
      "threshold"
    ],
    MULTTEST: [
      "adaptivefdr",
      "adaptivehochberg",
      "adaptiveholm",
      "afdr",
      "ahoc",
      "aholm",
      "bon",
      "bonferroni",
      "boot",
      "bootstrap",
      "center",
      "data",
      "dependentfdr",
      "dfdr",
      "epsilon",
      "fdr",
      "fdrboot",
      "fdrperm",
      "fic",
      "fisher_c",
      "hoc",
      "hochberg",
      "holm",
      "hom",
      "hommel",
      "inpvalues",
      "liptak",
      "lsu",
      "m0",
      "n",
      "nocenter",
      "noprint",
      "nopvalue",
      "notables",
      "nozeros",
      "nsample",
      "ntruenull",
      "order",
      "out",
      "outperm",
      "outsamp",
      "pdata",
      "permutation",
      "pfdr",
      "pi0",
      "plots",
      "ptruenull",
      "ranuni",
      "s",
      "seed",
      "sid",
      "sidak",
      "stepbon",
      "stepboot",
      "stepperm",
      "stepsid",
      "stouffer"
    ],
    MVOUTLIER: [
      "alphalev",
      "alphaleverage",
      "alphamarginallev",
      "alphamarginalleverage",
      "alphamarginalout",
      "alphamarginaloutlier",
      "alphamarglev",
      "alphamargout",
      "alphaout",
      "alphaoutlier",
      "applyroworder",
      "contam",
      "contamination",
      "corrupted",
      "data",
      "diagnosticoptions",
      "diagoptions",
      "diagopts",
      "eigenvec",
      "initialonly",
      "initonly",
      "loadings",
      "n",
      "ncomp",
      "ncompmax",
      "nmax",
      "npc",
      "npcmax",
      "nprincomp",
      "nprincompmax",
      "plots",
      "prefix",
      "proportionvariance",
      "propvar",
      "propvariance",
      "randomseed",
      "seed"
    ],
    MVPDIAGNOSE: [
      "data",
      "history",
      "loadings",
      "missing",
      "prefix",
      "rprefix"
    ],
    MVPMODEL: [
      "cov",
      "cv",
      "data",
      "missing",
      "ncomp",
      "nocenter",
      "nocvstdize",
      "noprint",
      "noscale",
      "out",
      "outloadings",
      "plots",
      "prefix",
      "rprefix",
      "stdscores"
    ],
    MVPMONITOR: [
      "data",
      "history",
      "loadings",
      "missing",
      "out",
      "outhistory",
      "prefix",
      "rprefix",
      "table"
    ],
    MWPCA: [
      "center",
      "data",
      "nthreads",
      "robust",
      "stepsize",
      "windowsize"
    ],
    NESTED: [
      "aov",
      "data"
    ],
    NETDRAW: [
      "annotate",
      "data",
      "fs",
      "fullscreen",
      "gout",
      "graphics",
      "imagemap",
      "lineprinter",
      "lp",
      "nodisplay",
      "out"
    ],
    NETWORK: [
      "deterministic",
      "direction",
      "distributed",
      "graph",
      "includeselflink",
      "indexoffset",
      "links",
      "linksquery",
      "logfreqtime",
      "logfrequencytime",
      "loglevel",
      "multilinks",
      "nodes",
      "nodesquery",
      "nodessubset",
      "nthreads",
      "outgraphlist",
      "outlinks",
      "outnodes",
      "selflinks",
      "smiles",
      "standardizedlabels",
      "standardizedlabelsout",
      "timetype"
    ],
    NLIN: [
      "alpha",
      "best",
      "bias",
      "converge",
      "convergeobj",
      "convergeparm",
      "data",
      "flow",
      "g4",
      "hougaard",
      "list",
      "listcode",
      "listdep",
      "listder",
      "maxiter",
      "maxsubit",
      "method",
      "nlinmeasures",
      "nohalve",
      "noitprint",
      "noprint",
      "outest",
      "plots",
      "print",
      "rho",
      "save",
      "sigsq",
      "singular",
      "smethod",
      "tau",
      "totalss",
      "trace",
      "uncorrecteddf",
      "xref"
    ],
    NLMIXED: [
      "absconv",
      "absfconv",
      "absftol",
      "absgconv",
      "absgtol",
      "abstol",
      "absxconv",
      "absxtol",
      "alpha",
      "asing",
      "asingular",
      "cfactor",
      "corr",
      "cov",
      "covsing",
      "dampstep",
      "data",
      "df",
      "diahes",
      "ds",
      "ebopt",
      "ebssfrac",
      "ebsstol",
      "ebsteps",
      "ebsubsteps",
      "ebtol",
      "ebzstart",
      "ecorr",
      "ecov",
      "eder",
      "empirical",
      "fconv",
      "fconv2",
      "fd",
      "fdh",
      "fdhes",
      "fdhessian",
      "fdigits",
      "flow",
      "fsize",
      "ftol",
      "ftol2",
      "g4",
      "gconv",
      "gtol",
      "hescal",
      "hess",
      "hs",
      "inhess",
      "inhessian",
      "instep",
      "itdetails",
      "lcd",
      "lcdeact",
      "lce",
      "lceps",
      "lcepsilon",
      "lcs",
      "lcsing",
      "lcsingular",
      "linesearch",
      "lis",
      "list",
      "listcode",
      "listdep",
      "listder",
      "lognote",
      "lsp",
      "lsprecision",
      "maxfu",
      "maxfunc",
      "maxit",
      "maxiter",
      "maxstep",
      "maxtime",
      "method",
      "minit",
      "miniter",
      "msing",
      "msingular",
      "noad",
      "noadscale",
      "optcheck",
      "outq",
      "qfac",
      "qmax",
      "qpoints",
      "qscalefac",
      "qtol",
      "radius",
      "rest",
      "restart",
      "salpha",
      "seed",
      "singchol",
      "singhess",
      "singsweep",
      "singvar",
      "sm",
      "smethod",
      "sp",
      "sprecision",
      "start",
      "subgrad",
      "subgradient",
      "tech",
      "technique",
      "trace",
      "upd",
      "update",
      "vsing",
      "vsingular",
      "xconv",
      "xref",
      "xsize",
      "xtol"
    ],
    NLMOD: [
      "absconv",
      "absfconv",
      "absftol",
      "absgconv",
      "absgtol",
      "abstol",
      "alpha",
      "corr",
      "cov",
      "data",
      "df",
      "ecorr",
      "ecov",
      "fconv",
      "ftol",
      "gconv",
      "gtol",
      "maxfu",
      "maxfunc",
      "maxit",
      "maxiter",
      "maxtime",
      "minit",
      "miniter",
      "noitprint",
      "noprint",
      "out",
      "singular",
      "tech",
      "technique"
    ],
    NNET: [
      "data",
      "inmodel",
      "missing",
      "nthreads",
      "standardize"
    ],
    NPAR1WAY: [
      "ab",
      "adjust",
      "align",
      "alpha",
      "anova",
      "conover",
      "correct",
      "d",
      "data",
      "dscf",
      "edf",
      "fp",
      "hl",
      "klotz",
      "ks",
      "median",
      "missing",
      "mood",
      "noprint",
      "perm",
      "plots",
      "savage",
      "scores",
      "st"
    ],
    ODSLIST: [
      "contents",
      "data",
      "name",
      "pagebreak",
      "print",
      "store"
    ],
    ODSTABLE: [
      "contents",
      "data",
      "name",
      "pagebreak",
      "store"
    ],
    ODSTEXT: [
      "contents",
      "data",
      "name",
      "pagebreak",
      "print",
      "store"
    ],
    OPTBINNING: [
      "adjustfactor",
      "data",
      "loglevel",
      "maxtime",
      "output",
      "param",
      "printlevel",
      "status"
    ],
    OPTEX: [
      "classparam",
      "coding",
      "data",
      "epsilon",
      "namelen",
      "nocode",
      "noprint",
      "seed",
      "status"
    ],
    OPTGRAPH: [
      "adj_matrix",
      "data_adj_matrix",
      "data_links",
      "data_matrix",
      "data_nodes",
      "data_nodes_sub",
      "direction",
      "filter_subgraph",
      "graph_direction",
      "graph_internal_format",
      "include_selflink",
      "internal_format",
      "links",
      "loglevel",
      "matrix",
      "nodes",
      "nodes_sub",
      "out_links",
      "out_nodes",
      "standardized_labels",
      "timetype"
    ],
    OPTIONS: [
      "define",
      "expand",
      "group",
      "hexvalue",
      "host",
      "listgroups",
      "listinsertappend",
      "listoptsave",
      "listrestrict",
      "lognumberformat",
      "long",
      "noexpand",
      "nohost",
      "nolognumberformat",
      "option",
      "port",
      "portable",
      "restrict",
      "short",
      "value"
    ],
    OPTLOAD: [
      "data",
      "key"
    ],
    OPTLP: [
      "algorithm",
      "algorithm2",
      "basis",
      "crossover",
      "data",
      "din",
      "dout",
      "dualin",
      "dualize",
      "dualout",
      "feastol",
      "iis",
      "instance",
      "logfreq",
      "loglevel",
      "maxiter",
      "maxtime",
      "objsense",
      "opttol",
      "pin",
      "pout",
      "presol",
      "presolver",
      "pricetype",
      "primalin",
      "primalout",
      "printfreq",
      "printlevel",
      "printlevel2",
      "queuesize",
      "save_only_if_optimal",
      "scale",
      "seed",
      "sol",
      "solver",
      "solver2",
      "stop_dg",
      "stop_di",
      "stop_pi",
      "table",
      "timetype"
    ],
    OPTLSO: [
      "absfconv",
      "cachein",
      "cachemax",
      "cacheout",
      "cachetol",
      "feastol",
      "firstgen",
      "lastgen",
      "lincon",
      "logfreq",
      "loglevel",
      "maxfunc",
      "maxgen",
      "maxtime",
      "mpsdata",
      "nglobal",
      "nlincon",
      "nlocal",
      "objective",
      "paretomax",
      "popsize",
      "primalin",
      "primalout",
      "printlevel",
      "qpsdata",
      "seed",
      "variables"
    ],
    OPTMILP: [
      "absobjgap",
      "absoluteobjectivegap",
      "allcuts",
      "basis",
      "conflictsearch",
      "cutclique",
      "cutflowcover",
      "cutflowpath",
      "cutgomory",
      "cutgub",
      "cutimplied",
      "cutknapsack",
      "cutlap",
      "cutmilifted",
      "cutmir",
      "cutmulticommodity",
      "cutoff",
      "cuts",
      "cutsfactor",
      "cutstrategy",
      "cutzerohalf",
      "data",
      "dout",
      "dualout",
      "emphasis",
      "heuristics",
      "instance",
      "inttol",
      "maxnodes",
      "maxsols",
      "maxtime",
      "nodesel",
      "nthreads",
      "objsense",
      "pout",
      "presolver",
      "pricetype",
      "primalin",
      "primalout",
      "printfreq",
      "printlevel",
      "printlevel2",
      "priority",
      "probe",
      "relobjgap",
      "restarts",
      "scale",
      "seed",
      "strongiter",
      "stronglen",
      "symmetry",
      "table",
      "target",
      "timetype",
      "varsel"
    ],
    OPTMODEL: [
      "cdigits",
      "errorlimit",
      "fd",
      "fdigits",
      "forcefd",
      "forcepresolve",
      "initvar",
      "intfuzz",
      "maxlablen",
      "misscheck",
      "msglimit",
      "noinitvar",
      "nomisscheck",
      "pdigits",
      "pmatrix",
      "presolver",
      "prestol",
      "printlevel",
      "pwidth",
      "varfuzz"
    ],
    OPTNET: [
      "data_links",
      "data_matrix",
      "data_nodes",
      "data_nodes_sub",
      "direction",
      "graph_direction",
      "graph_internal_format",
      "include_selflink",
      "internal_format",
      "links",
      "loglevel",
      "matrix",
      "nodes",
      "nodes_sub",
      "out_links",
      "out_nodes",
      "standardized_labels",
      "timetype"
    ],
    OPTNETWORK: [
      "deterministic",
      "direction",
      "distributed",
      "graph",
      "includeselflink",
      "indexoffset",
      "links",
      "logfreqtime",
      "logfrequencytime",
      "loglevel",
      "multilinks",
      "nodes",
      "nodessubset",
      "nthreads",
      "outgraphlist",
      "outlinks",
      "outnodes",
      "selflinks",
      "smiles",
      "standardizedlabels",
      "standardizedlabelsout",
      "timetype"
    ],
    OPTQP: [
      "data",
      "dout",
      "dualitygap",
      "dualout",
      "dualtol",
      "feastol",
      "iis",
      "instance",
      "logfreq",
      "loglevel",
      "maxiter",
      "maxtime",
      "nthreads",
      "numthreads",
      "objsense",
      "optol",
      "pout",
      "presol",
      "presolver",
      "primalout",
      "primaltol",
      "printfreq",
      "printlevel",
      "printlevel2",
      "save_only_if_optimal",
      "stop_dg",
      "stop_di",
      "stop_pi",
      "table",
      "timetype"
    ],
    OPTSAVE: [
      "key",
      "out"
    ],
    ORTHOREG: [
      "data",
      "noprint",
      "order",
      "outest",
      "singular"
    ],
    PANEL: [
      "btwng",
      "btwnt",
      "corrb",
      "corrout",
      "covb",
      "covout",
      "dasilva",
      "data",
      "fixone",
      "fixonetime",
      "fixtwo",
      "fuller",
      "m",
      "noint",
      "noprint",
      "outcorr",
      "outcov",
      "outest",
      "outtrans",
      "parks",
      "phi",
      "plots",
      "pooled",
      "ranone",
      "rantwo",
      "rho",
      "singular",
      "vcomp"
    ],
    PARETO: [
      "anno",
      "anno2",
      "annotate",
      "annotate2",
      "data",
      "formchar",
      "gout",
      "lineprinter"
    ],
    PARTITION: [
      "data",
      "event",
      "eventprop",
      "nthreads",
      "partind",
      "samppct",
      "samppct2",
      "samppctevt",
      "seed"
    ],
    PATHING: [
      "adjacent",
      "data",
      "encodeitem",
      "filterinnerops",
      "filterouterops",
      "filters",
      "hashfunction",
      "nomerge",
      "omitduplicate",
      "omitleadingblanks",
      "omittrailingblanks",
      "savehash",
      "savesequtransmap",
      "savetransactions",
      "supportrange",
      "table",
      "transactionseparator"
    ],
    PCA: [
      "cov",
      "covariance",
      "data",
      "method",
      "n",
      "noint",
      "outstat",
      "parprefix",
      "plots",
      "pprefix",
      "prefix",
      "rprefix",
      "sing",
      "singular",
      "standard",
      "std",
      "vardef"
    ],
    PDLREG: [
      "all",
      "converge",
      "corrb",
      "covb",
      "data",
      "dw",
      "dwprob",
      "itprint",
      "maxiter",
      "method",
      "noint",
      "noprint",
      "partial"
    ],
    PHREG: [
      "alpha",
      "atrisk",
      "covm",
      "covout",
      "covs",
      "covsandwich",
      "data",
      "inest",
      "multipass",
      "namelen",
      "noprint",
      "nosummary",
      "outest",
      "plots",
      "simple"
    ],
    PHSELECT: [
      "absconv",
      "absfconv",
      "absftol",
      "absgconv",
      "absgtol",
      "abstol",
      "absxconv",
      "absxtol",
      "alpha",
      "corrb",
      "covb",
      "data",
      "fconv",
      "fconv2",
      "ftol",
      "ftol2",
      "gconv",
      "gconv2",
      "gtol",
      "gtol2",
      "hessian",
      "ithist",
      "lassorho",
      "lassosteps",
      "lassotol",
      "loglikenull",
      "maxfu",
      "maxfunc",
      "maxit",
      "maxiter",
      "maxtime",
      "minit",
      "miniter",
      "noclprint",
      "normalize",
      "nostderr",
      "partfit",
      "tech",
      "technique",
      "xconv",
      "xtol"
    ],
    PLAN: [
      "ordered",
      "seed"
    ],
    PLM: [
      "alpha",
      "ddfmethod",
      "esteps",
      "format",
      "maxlen",
      "noclprint",
      "noinfo",
      "noprint",
      "percentile",
      "percentiles",
      "plots",
      "restore",
      "seed",
      "singchol",
      "singres",
      "singular",
      "source",
      "stmtorder",
      "whereformat",
      "zeta"
    ],
    PLS: [
      "censcale",
      "cv",
      "cvtest",
      "data",
      "details",
      "method",
      "missing",
      "nfac",
      "nocenter",
      "nocvstdize",
      "noprint",
      "noscale",
      "plots",
      "varscale",
      "varss"
    ],
    PLSMOD: [
      "censcale",
      "cvtest",
      "data",
      "details",
      "method",
      "nfac",
      "nocenter",
      "noclprint",
      "nocvstdize",
      "noscale",
      "varss"
    ],
    PM: [
      "caledata",
      "calendar",
      "collapse",
      "data",
      "date",
      "daylength",
      "daystart",
      "fbdate",
      "finishbefore",
      "fixfinish",
      "holidata",
      "holiday",
      "interval",
      "intper",
      "nacts",
      "nadj",
      "name",
      "nnodes",
      "nodisplay",
      "noutil",
      "nresreq",
      "out",
      "project",
      "projectname",
      "projectsummary",
      "projname",
      "resin",
      "reslevel",
      "resourcein",
      "resourceout",
      "resourcesched",
      "resout",
      "ressched",
      "resusage",
      "rout",
      "rsched",
      "rschedule",
      "setfinishmilestone",
      "sin",
      "summary",
      "summaryname",
      "suppressobswarn",
      "workdata"
    ],
    POWER: [
      "plotonly"
    ],
    PREFIXSPAN: [
      "data",
      "maxlen",
      "maxlength",
      "maxoutputsequences",
      "maxoutseq",
      "pctsup",
      "pctsupport",
      "sup_pct",
      "suppct",
      "support",
      "table"
    ],
    PRINCOMP: [
      "cov",
      "covariance",
      "data",
      "n",
      "noint",
      "noprint",
      "out",
      "outstat",
      "parprefix",
      "plots",
      "pprefix",
      "prefix",
      "sing",
      "singular",
      "standard",
      "std",
      "vardef"
    ],
    PRINQUAL: [
      "app",
      "approx",
      "approximations",
      "apr",
      "aprefix",
      "cco",
      "cconverge",
      "cha",
      "change",
      "con",
      "converge",
      "cor",
      "correlations",
      "cov",
      "covariance",
      "data",
      "dum",
      "dummy",
      "ini",
      "inititer",
      "max",
      "maxiter",
      "mdp",
      "mdpref",
      "met",
      "method",
      "mon",
      "monotone",
      "n",
      "noc",
      "nocheck",
      "nom",
      "nomiss",
      "nop",
      "noprint",
      "out",
      "plots",
      "pre",
      "prefix",
      "ref",
      "refresh",
      "rei",
      "reiterate",
      "rep",
      "replace",
      "sco",
      "scores",
      "sing",
      "singular",
      "standard",
      "std",
      "tpr",
      "tprefix",
      "tst",
      "tstandard",
      "typ",
      "type",
      "unt",
      "untie"
    ],
    PRINT: [
      "blank",
      "blankline",
      "contents",
      "d",
      "data",
      "double",
      "grand_label",
      "grandtot_label",
      "grandtotal_label",
      "gtot_label",
      "gtotal_label",
      "heading",
      "l",
      "label",
      "n",
      "no4kleaprule",
      "noobs",
      "nosumlabel",
      "obs",
      "r",
      "round",
      "rows",
      "s",
      "split",
      "style",
      "sumlabel",
      "uniform",
      "width"
    ],
    PRINTTO: [
      "file",
      "label",
      "log",
      "name",
      "new",
      "print",
      "unit"
    ],
    PROBIT: [
      "c",
      "cvout",
      "data",
      "gout",
      "hprob",
      "inest",
      "inversecl",
      "lackfit",
      "log",
      "log10",
      "namelen",
      "noprint",
      "optc",
      "order",
      "outest",
      "plot",
      "plots",
      "xdata"
    ],
    PROTO: [
      "encrypt",
      "hide",
      "label",
      "nosignals",
      "pack",
      "package",
      "stdcall",
      "structpack"
    ],
    PRTDEF: [
      "data",
      "delete",
      "foreign",
      "list",
      "replace",
      "usesashelp"
    ],
    PRTEXP: [
      "out",
      "usesashelp"
    ],
    PSMATCH: [
      "data",
      "region"
    ],
    PWENCODE: [
      "in",
      "method",
      "out"
    ],
    PYTHON: [
      "echo",
      "infile",
      "restart",
      "terminate",
      "timeout"
    ],
    QDEVICE: [
      "c",
      "cat",
      "catalog",
      "devloc",
      "out",
      "reg",
      "registry",
      "report",
      "support",
      "units"
    ],
    QKB: [
      "noprint",
      "out"
    ],
    QLIM: [
      "corrb",
      "corrout",
      "covb",
      "covest",
      "covout",
      "data",
      "itprint",
      "method",
      "ndraw",
      "noprint",
      "outest",
      "printall",
      "seed"
    ],
    QRUN: [
      "circuit",
      "data",
      "noise",
      "nthreads",
      "provider",
      "simmethod"
    ],
    QTRSELECT: [
      "alpha",
      "cov",
      "data",
      "noclprint"
    ],
    QUANTLIFE: [
      "alpha",
      "ci",
      "data",
      "gridsize",
      "inittau",
      "kappa",
      "log",
      "maxit",
      "method",
      "namelen",
      "nrep",
      "outbootest",
      "plots",
      "seed",
      "tolerance"
    ],
    QUANTREG: [
      "algorithm",
      "alpha",
      "ci",
      "data",
      "inest",
      "namelen",
      "order",
      "outest",
      "plots",
      "pp"
    ],
    QUANTSELECT: [
      "data",
      "maxmacro",
      "nprint",
      "outdesign",
      "plots",
      "seed",
      "testdata",
      "valdata"
    ],
    R: [
      "infile",
      "restart",
      "terminate"
    ],
    RANK: [
      "data",
      "descending",
      "f",
      "fn1",
      "fraction",
      "groups",
      "n1",
      "normal",
      "nplus1",
      "out",
      "p",
      "percent",
      "preserverawbyvalues",
      "savage",
      "ties"
    ],
    REG: [
      "all",
      "alpha",
      "annotate",
      "corr",
      "covout",
      "data",
      "edf",
      "gout",
      "lineprinter",
      "noprint",
      "outest",
      "outseb",
      "outsscp",
      "outstb",
      "outvif",
      "pcomit",
      "plots",
      "press",
      "ridge",
      "rsquare",
      "simple",
      "singular",
      "tableout",
      "usscp"
    ],
    REGISTERMODEL: [
      "algorithm",
      "data",
      "description",
      "function",
      "modeler",
      "name",
      "replace"
    ],
    REGISTRY: [
      "clearsasuser",
      "comparereg1",
      "comparereg2",
      "compareto",
      "debugoff",
      "debugon",
      "export",
      "followlinks",
      "fullstatus",
      "import",
      "keysonly",
      "levels",
      "list",
      "listhelp",
      "listreg",
      "listuser",
      "startat",
      "uninstall",
      "upcase",
      "upcaseall",
      "usesashelp"
    ],
    REGSELECT: [
      "alpha",
      "data",
      "noclprint"
    ],
    RELIABILITY: [
      "data",
      "gout",
      "namelen"
    ],
    REPORT: [
      "bypageno",
      "caption",
      "center",
      "completecols",
      "completerows",
      "contents",
      "data",
      "exclnpwgt",
      "exclnpwgts",
      "list",
      "missing",
      "named",
      "noalias",
      "nocenter",
      "nocompletecols",
      "nocompleterows",
      "noexec",
      "noexecute",
      "noheader",
      "nothreads",
      "out",
      "outrept",
      "pctldef",
      "qmarkers",
      "qmethod",
      "qntldef",
      "report",
      "showall",
      "spanrows",
      "split",
      "style",
      "threads",
      "vardef"
    ],
    RISK: [],
    ROBUSTREG: [
      "covout",
      "data",
      "fwls",
      "inest",
      "itprint",
      "method",
      "namelen",
      "order",
      "outest",
      "plots",
      "seed"
    ],
    RPCA: [
      "center",
      "colstatistics",
      "data",
      "decomp",
      "fixedmu",
      "lambda",
      "lambdaweight",
      "maxiter",
      "method",
      "mu",
      "nthreads",
      "outerror",
      "outlowrank",
      "outsparse",
      "scale",
      "tolerance"
    ],
    RSREG: [
      "data",
      "noprint",
      "out",
      "plots"
    ],
    S3: [
      "authdomain",
      "authscope",
      "awsconfig",
      "awscredentials",
      "config",
      "credentialsprofile",
      "keyid",
      "nossl",
      "profile",
      "region",
      "rolearn",
      "rolename",
      "secret",
      "session",
      "ssl"
    ],
    SANDWICH: [
      "data",
      "sparse"
    ],
    SCAPROC: [],
    SCORE: [
      "data",
      "nostd",
      "out",
      "predict",
      "residual",
      "score",
      "type"
    ],
    SCOREACCEL: [
      "sessref"
    ],
    SEMISUPLEARN: [
      "data",
      "gamma",
      "label",
      "maxiter",
      "nthreads"
    ],
    SEQDESIGN: [
      "altref",
      "boundaryscale",
      "bscale",
      "errspend",
      "maxinfo",
      "plots",
      "pss",
      "stopprob"
    ],
    SEQMC: [
      "data",
      "k",
      "nsamples",
      "nsamplestoverify",
      "pctsup",
      "pctsupport",
      "seed",
      "sup_pct",
      "suppct",
      "support",
      "table"
    ],
    SEQTEST: [
      "betaboundary",
      "betaoverlap",
      "boundary",
      "boundaryadj",
      "boundarykey",
      "boundaryscale",
      "bscale",
      "cialpha",
      "citype",
      "condpower",
      "data",
      "errspend",
      "errspendmin",
      "maxinfo",
      "nstages",
      "order",
      "overlap",
      "parms",
      "plots",
      "predpower",
      "pss",
      "rci",
      "stopprob"
    ],
    SEVERITY: [
      "covout",
      "crit",
      "criteria",
      "criterion",
      "data",
      "edf",
      "edfalpha",
      "empiricalcdf",
      "inest",
      "initsample",
      "instore",
      "namelen",
      "noclprint",
      "noprint",
      "objective",
      "outcdf",
      "outest",
      "outmodelinfo",
      "outstat",
      "outstore",
      "plots",
      "print",
      "vardef"
    ],
    SEVSELECT: [
      "covout",
      "crit",
      "criteria",
      "criterion",
      "data",
      "edf",
      "empiricalcdf",
      "inest",
      "initsample",
      "noclprint",
      "noprint",
      "objective",
      "outest",
      "outmodelinfo",
      "outstat",
      "outstore",
      "print",
      "selectnlotech",
      "selectout",
      "vardef",
      "zeroest"
    ],
    SGMAP: [
      "cycleattrs",
      "dattrmap",
      "des",
      "description",
      "mapcs",
      "mapdata",
      "maprespdata",
      "noautolegend",
      "nocycleattrs",
      "noopaque",
      "opaque",
      "plotcs",
      "plotdata",
      "rattrmap"
    ],
    SGPANEL: [
      "aspect",
      "cycleattrs",
      "data",
      "dattrmap",
      "des",
      "description",
      "noautolegend",
      "nocycleattrs",
      "noopaque",
      "nosubpixel",
      "opaque",
      "pad",
      "pctlevel",
      "pctndec",
      "rattrmap",
      "sganno",
      "subpixel"
    ],
    SGPIE: [
      "data",
      "dattrmap",
      "des",
      "description",
      "noautolegend",
      "noopaque",
      "opaque"
    ],
    SGPLOT: [
      "aspect",
      "cycleattrs",
      "data",
      "dattrmap",
      "des",
      "description",
      "noautolegend",
      "noborder",
      "nocycleattrs",
      "noopaque",
      "nosubpixel",
      "nowall",
      "opaque",
      "pad",
      "pctlevel",
      "pctndec",
      "rattrmap",
      "sganno",
      "subpixel",
      "tmplout",
      "uniform"
    ],
    SGRENDER: [
      "data",
      "dattrmap",
      "des",
      "description",
      "name",
      "object",
      "objectlabel",
      "sganno",
      "template"
    ],
    SGSCATTER: [
      "backcolor",
      "data",
      "datacolors",
      "datacontrastcolors",
      "datalinepatterns",
      "datasymbols",
      "dattrmap",
      "des",
      "description",
      "noopaque",
      "nosubpixel",
      "opaque",
      "pad",
      "rattrmap",
      "sganno",
      "subpixel",
      "tmplout",
      "wallcolor"
    ],
    SHAPLEY: [
      "data",
      "impute",
      "loglevel",
      "referencedata"
    ],
    SHEWHART: [
      "anno",
      "anno2",
      "annotate",
      "annotate2",
      "box",
      "data",
      "formchar",
      "gout",
      "hist",
      "history",
      "limits",
      "lineprinter",
      "table",
      "testhtml",
      "testurls"
    ],
    SIM2D: [
      "data",
      "narrow",
      "noprint",
      "outsim",
      "plots"
    ],
    SIMILARITY: [
      "data",
      "order",
      "out",
      "outmeasure",
      "outpath",
      "outsequence",
      "outsum",
      "plots",
      "print",
      "printdetails",
      "seasonality",
      "sortnames"
    ],
    SIMLIN: [
      "data",
      "est",
      "estprint",
      "interim",
      "noprint",
      "nored",
      "outest",
      "start",
      "total",
      "type"
    ],
    SIMNORMAL: [
      "data",
      "numreal",
      "out",
      "outcond",
      "outseed",
      "seed",
      "seedby",
      "singular1",
      "singular2"
    ],
    SIMSYSTEM: [
      "cdf",
      "data",
      "momentreps",
      "mreps",
      "n",
      "noprint",
      "nrep",
      "pdf",
      "plots",
      "quantile",
      "seed",
      "simpletol",
      "system"
    ],
    SMCALIB: [
      "maxobs",
      "name",
      "noplot",
      "nthreads"
    ],
    SMPROJECT: [
      "a",
      "alpha",
      "best",
      "data",
      "fa",
      "fh",
      "forcealpha",
      "forceholdout",
      "h",
      "holdout",
      "id",
      "n",
      "name",
      "score",
      "scoredata",
      "select"
    ],
    SMSCORE: [
      "maxobs",
      "models",
      "name",
      "noplot",
      "nthreads",
      "rep",
      "scorerepository"
    ],
    SMSELECT: [
      "input",
      "name"
    ],
    SMSPEC: [],
    SORT: [
      "ascii",
      "danish",
      "data",
      "datecopy",
      "dupout",
      "ebcdic",
      "equals",
      "finnish",
      "force",
      "national",
      "nodupkey",
      "noequals",
      "norwegian",
      "nothreads",
      "nounikey",
      "nounikeys",
      "nouniquekey",
      "nouniquekeys",
      "out",
      "overwrite",
      "presorted",
      "reverse",
      "size",
      "sortseq",
      "sortsize",
      "swedish",
      "tagsort",
      "threads",
      "uniout",
      "uniqueout"
    ],
    SPARSEML: [
      "c",
      "maxiters",
      "nthreads",
      "printlevel",
      "regl1",
      "regl2",
      "seed",
      "tolerance"
    ],
    SPC: [
      "data",
      "limits",
      "nthreads",
      "processname",
      "processvalue",
      "subgroupname",
      "subgroupvalue"
    ],
    SPDO: [
      "lib",
      "library"
    ],
    SPECTRA: [
      "a",
      "adjmean",
      "altw",
      "center",
      "coef",
      "cross",
      "data",
      "k",
      "out",
      "p",
      "ph",
      "s",
      "whitetest"
    ],
    SPP: [
      "data",
      "desc",
      "descend",
      "descending",
      "namelen",
      "plots"
    ],
    SQL: [
      "_method",
      "_tree",
      "constdatetime",
      "dictdiag",
      "double",
      "dquote",
      "errorstop",
      "exec",
      "exitcode",
      "feedback",
      "flow",
      "inobs",
      "ipassthru",
      "loops",
      "noconstdatetime",
      "nodictdiag",
      "nodouble",
      "noerrorstop",
      "noexec",
      "nofeedback",
      "noipassthru",
      "nonumber",
      "noprint",
      "noprompt",
      "noremerge",
      "nosortmsg",
      "nostimer",
      "nothreads",
      "nowarnrecurs",
      "number",
      "outobs",
      "print",
      "prompt",
      "reduceput",
      "reduceputobs",
      "reduceputvalues",
      "remerge",
      "sortmsg",
      "sortseq",
      "stimer",
      "stopontrunc",
      "threads",
      "ubufsize",
      "undo_policy",
      "warnrecurs"
    ],
    SQOOP: [
      "command",
      "dbpwd",
      "dbuser",
      "deletewf",
      "hadooppwd",
      "hadoopuser",
      "hive_server",
      "hive_uri",
      "jobtracker",
      "namenode",
      "oozieurl",
      "passwordfile",
      "wfhdfspath"
    ],
    SSM: [
      "breakpeaks",
      "data",
      "noprint",
      "optimizer",
      "plots",
      "printall",
      "stateinfo",
      "zsparse"
    ],
    STANDARD: [
      "data",
      "exclnpwgt",
      "exclnpwgts",
      "m",
      "mean",
      "noprint",
      "out",
      "preserverawbyvalues",
      "print",
      "replace",
      "s",
      "std",
      "vardef"
    ],
    STATESPACE: [
      "armax",
      "back",
      "cancorr",
      "covb",
      "data",
      "dettol",
      "dimmax",
      "interval",
      "intper",
      "itprint",
      "klag",
      "lagmax",
      "lead",
      "maxit",
      "minic",
      "nocenter",
      "noest",
      "noprint",
      "out",
      "outar",
      "outmodel",
      "parmtol",
      "pastmin",
      "print",
      "printout",
      "residest",
      "sigcorr",
      "singular"
    ],
    STDIZE: [
      "add",
      "data",
      "fuzz",
      "initial",
      "keeplen",
      "method",
      "missing",
      "mult",
      "nmarkers",
      "nomiss",
      "norm",
      "out",
      "outstat",
      "pctldef",
      "pctlmtd",
      "pctlpts",
      "pstat",
      "replace",
      "reponly",
      "snorm",
      "unstd",
      "unstdize",
      "vardef"
    ],
    STDRATE: [
      "alpha",
      "cl",
      "data",
      "effect",
      "m",
      "method",
      "plots",
      "refdata",
      "side",
      "sided",
      "sides",
      "stat"
    ],
    STEPDISC: [
      "all",
      "bcorr",
      "bcov",
      "bsscp",
      "data",
      "include",
      "maxmacro",
      "maxstep",
      "method",
      "pcorr",
      "pcov",
      "pr2e",
      "pr2entry",
      "pr2s",
      "pr2stay",
      "psscp",
      "short",
      "simple",
      "singular",
      "sle",
      "slentry",
      "sls",
      "slstay",
      "start",
      "stdmean",
      "stop",
      "tcorr",
      "tcov",
      "tsscp",
      "wcorr",
      "wcov",
      "wsscp"
    ],
    STREAM: [
      "mod",
      "noabsscmt",
      "outfile",
      "prescol",
      "quoting",
      "resetdelim",
      "text"
    ],
    STYLEGAN: [
      "data",
      "deterministic",
      "imagesize",
      "numsamples",
      "scoreseed",
      "seed",
      "usegpu"
    ],
    SUMMARY: [
      "alpha",
      "chartype",
      "classdata",
      "clm",
      "completetypes",
      "css",
      "data",
      "descend",
      "descending",
      "descendtypes",
      "exclnpwgt",
      "exclnpwgts",
      "exclusive",
      "fw",
      "idmin",
      "incas",
      "kurt",
      "kurtosis",
      "lclm",
      "max",
      "maxdec",
      "mean",
      "median",
      "min",
      "missing",
      "mode",
      "n",
      "nmiss",
      "nolabel",
      "nonobs",
      "noprint",
      "nothreads",
      "notrap",
      "nway",
      "order",
      "p1",
      "p10",
      "p20",
      "p25",
      "p30",
      "p40",
      "p5",
      "p50",
      "p60",
      "p70",
      "p75",
      "p80",
      "p90",
      "p95",
      "p99",
      "pbt",
      "pctldef",
      "print",
      "printall",
      "printalltypes",
      "printids",
      "printidvars",
      "probt",
      "q1",
      "q3",
      "qmarkers",
      "qmethod",
      "qntldef",
      "qrange",
      "range",
      "skew",
      "skewness",
      "stackods",
      "stackodsoutput",
      "std",
      "stddev",
      "stderr",
      "sum",
      "sumsize",
      "sumwgt",
      "t",
      "threads",
      "uclm",
      "uss",
      "var",
      "vardef"
    ],
    SUPERLEARNER: [
      "applyroworder",
      "data",
      "method",
      "restore",
      "seed"
    ],
    SURVEYFREQ: [
      "data",
      "missing",
      "n",
      "nomcar",
      "nosummary",
      "order",
      "page",
      "r",
      "rate",
      "total",
      "varheader",
      "varmethod"
    ],
    SURVEYIMPUTE: [
      "data",
      "method",
      "ndonors",
      "noprint",
      "order",
      "repweightstype",
      "seed",
      "varmethod"
    ],
    SURVEYLOGISTIC: [
      "alpha",
      "data",
      "missing",
      "n",
      "nomcar",
      "order",
      "r",
      "rate",
      "total",
      "truncate",
      "varmethod"
    ],
    SURVEYMEANS: [
      "all",
      "allgeo",
      "alpha",
      "clm",
      "clsum",
      "cv",
      "cvsum",
      "data",
      "deciles",
      "df",
      "geomean",
      "gmstderr",
      "lclm",
      "lclsum",
      "max",
      "mean",
      "median",
      "min",
      "missing",
      "n",
      "ncluster",
      "nmiss",
      "nobs",
      "nomcar",
      "nonsymcl",
      "nosparse",
      "order",
      "percentile",
      "q1",
      "q3",
      "quantile",
      "quartiles",
      "r",
      "range",
      "rate",
      "stacking",
      "std",
      "stderr",
      "sum",
      "sumwgt",
      "t",
      "total",
      "uclm",
      "uclsum",
      "var",
      "varmethod",
      "varsum"
    ],
    SURVEYPHREG: [
      "data",
      "missing",
      "n",
      "nomcar",
      "noprint",
      "order",
      "r",
      "rate",
      "total",
      "varmethod"
    ],
    SURVEYREG: [
      "alpha",
      "data",
      "missing",
      "n",
      "nomcar",
      "order",
      "r",
      "rate",
      "total",
      "truncate",
      "varmethod"
    ],
    SURVEYSELECT: [
      "certsize",
      "data",
      "jtprobs",
      "m",
      "maxsize",
      "method",
      "minsize",
      "n",
      "nmax",
      "nmin",
      "noprint",
      "out",
      "outall",
      "outhits",
      "outseed",
      "outsize",
      "outsort",
      "rate",
      "reps",
      "samprate",
      "sampsize",
      "seed",
      "selectall",
      "sort",
      "stats"
    ],
    SVDD: [
      "data",
      "fraction",
      "nbins",
      "noprint",
      "nthreads",
      "outlier_fraction",
      "outsv",
      "score",
      "standardize",
      "std",
      "sv",
      "ucc",
      "useconstantcolumn"
    ],
    SVMACHINE: [
      "applyroworder",
      "c",
      "data",
      "earlystop",
      "epsilon",
      "iterationreport",
      "maxiter",
      "maxsv",
      "method",
      "noprint",
      "noscale",
      "nthreads",
      "printtarget",
      "regl1",
      "regl2",
      "scale",
      "seed",
      "tolerance",
      "usemiss"
    ],
    SYSLIN: [
      "all",
      "alpha",
      "converge",
      "cov3out",
      "covout",
      "data",
      "fiml",
      "first",
      "it3sls",
      "itprint",
      "itsur",
      "k",
      "liml",
      "maxiter",
      "melo",
      "noinclude",
      "noprint",
      "ols",
      "out",
      "outcov",
      "outcov3",
      "outest",
      "outsscp",
      "reduced",
      "sdiag",
      "simple",
      "singular",
      "sur",
      "usscp",
      "usscp2",
      "vardef"
    ],
    TABULARGAN: [
      "data",
      "deterministic",
      "numsamples",
      "scoreseed",
      "seed",
      "usegpu"
    ],
    TABULATE: [
      "alpha",
      "classdata",
      "contents",
      "data",
      "exclnpwgt",
      "exclnpwgts",
      "exclusive",
      "f",
      "format",
      "formchar",
      "missing",
      "noseps",
      "nothreads",
      "order",
      "out",
      "pctldef",
      "qmarkers",
      "qmethod",
      "qntldef",
      "s",
      "style",
      "threads",
      "trap",
      "vardef"
    ],
    TEMPLATE: [],
    TEXTCATEGORY: [
      "concept",
      "data",
      "language",
      "syntaxerrors",
      "tokenizer"
    ],
    TEXTCATSCORE: [
      "algorithm",
      "data",
      "doctype",
      "inmodel",
      "outdocmatch",
      "outmatch"
    ],
    TEXTCONCEPT: [
      "data",
      "language",
      "predefinedner",
      "syntaxerrors",
      "tokenizer"
    ],
    TEXTCONCEPTSCORE: [
      "data",
      "dropconcepts",
      "inmodel",
      "inparse",
      "language",
      "matchtype",
      "outfact",
      "outparse",
      "outrulematch"
    ],
    TEXTMINE: [
      "data",
      "language",
      "newvarnames",
      "nthreads"
    ],
    TEXTNEARDUP: [
      "data",
      "step",
      "threshold"
    ],
    TEXTPROFILE: [
      "data",
      "document",
      "intermediate",
      "language",
      "sentences",
      "tokens"
    ],
    TEXTRULE: [
      "cutoff",
      "data",
      "exclude",
      "generatefact",
      "language",
      "nopredefinedner",
      "reduce"
    ],
    TEXTSENTIMENT: [
      "data",
      "language",
      "predefinedsentiment",
      "syntaxerrors"
    ],
    TEXTSENTSCORE: [
      "data",
      "inmodel",
      "language",
      "matchtype",
      "outmatch"
    ],
    TEXTSUMMARY: [
      "data",
      "entities",
      "language",
      "maxsentences"
    ],
    TIMEID: [
      "data",
      "maxerror",
      "nbyobs",
      "outfreq",
      "outinterval",
      "outintervaldetails",
      "plot",
      "print"
    ],
    TIMESERIES: [
      "crossplots",
      "data",
      "maxerror",
      "out",
      "outcorr",
      "outcrosscorr",
      "outdecomp",
      "outseason",
      "outsum",
      "outtrend",
      "plots",
      "print",
      "printdetails",
      "seasonality",
      "sortnames"
    ],
    TMODEL: [
      "block",
      "data",
      "details",
      "flow",
      "graph",
      "list",
      "listall",
      "listcode",
      "listdep",
      "listder",
      "maxerrors",
      "memoryuse",
      "model",
      "ndec",
      "noprint",
      "nostore",
      "outmodel",
      "outparms",
      "parmsdata",
      "plots",
      "printall",
      "trace",
      "xref"
    ],
    TMSCORE: [
      "config",
      "data",
      "doc",
      "outparent",
      "svddocpro",
      "svdu",
      "terms"
    ],
    TPSPLINE: [
      "data"
    ],
    TRANSPOSE: [
      "data",
      "delim",
      "delimiter",
      "label",
      "let",
      "name",
      "out",
      "prefix",
      "suffix"
    ],
    TRANSREG: [
      "add",
      "additive",
      "adp",
      "adprefix",
      "aip",
      "aiprefix",
      "alp",
      "alpha",
      "app",
      "approx",
      "approximations",
      "can",
      "canonical",
      "ccc",
      "cco",
      "cconverge",
      "cdp",
      "cdprefix",
      "cec",
      "cil",
      "cilprefix",
      "cip",
      "ciprefix",
      "ciu",
      "ciuprefix",
      "cl",
      "cli",
      "clm",
      "cml",
      "cmlprefix",
      "cmuprefix",
      "coe",
      "coefficients",
      "con",
      "converge",
      "coo",
      "coordinates",
      "cpc",
      "cpr",
      "cprefix",
      "cqc",
      "dap",
      "dapproximations",
      "data",
      "dep",
      "dependent",
      "des",
      "design",
      "det",
      "detail",
      "dre",
      "dreplace",
      "dum",
      "dummy",
      "his",
      "history",
      "iap",
      "iapproximations",
      "ind",
      "individual",
      "ire",
      "ireplace",
      "lev",
      "leverage",
      "lil",
      "lilprefix",
      "liu",
      "liuprefix",
      "lml",
      "lmlprefix",
      "lmu",
      "lmuprefix",
      "lpr",
      "lprefix",
      "mac",
      "macro",
      "max",
      "maxiter",
      "mea",
      "means",
      "mec",
      "method",
      "mon",
      "monotone",
      "mpc",
      "mqc",
      "mrc",
      "mre",
      "mredundancy",
      "nca",
      "ncan",
      "noi",
      "noint",
      "nom",
      "nomiss",
      "nop",
      "noprint",
      "nor",
      "norestore",
      "norestoremissing",
      "nos",
      "noscores",
      "noz",
      "nozero",
      "nozeroconstant",
      "nsr",
      "ord",
      "order",
      "outtest",
      "pbo",
      "pboxcoxtable",
      "pdp",
      "pdprefix",
      "plots",
      "pprefix",
      "pre",
      "predicted",
      "rdprefix",
      "red",
      "redundancy",
      "reference",
      "rei",
      "reiterate",
      "rep",
      "replace",
      "res",
      "residuals",
      "rpd",
      "rpr",
      "rprefix",
      "rsq",
      "rsquare",
      "sep",
      "separators",
      "sho",
      "short",
      "sin",
      "singular",
      "sol",
      "solve",
      "ss2",
      "tdp",
      "tdprefix",
      "tes",
      "test",
      "tip",
      "tiprefix",
      "tstandard",
      "tsu",
      "tsuffix",
      "typ",
      "type",
      "unt",
      "untie",
      "uti",
      "utilities"
    ],
    TRANTAB: [
      "nls",
      "table"
    ],
    TREE: [
      "cframe",
      "data",
      "des",
      "descending",
      "description",
      "dis",
      "dissimilar",
      "dock",
      "fc",
      "fillchar",
      "gout",
      "h",
      "haxis",
      "height",
      "hor",
      "hordisplay",
      "horizontal",
      "hpages",
      "inc",
      "jc",
      "joinchar",
      "lc",
      "leafchar",
      "level",
      "lineprinter",
      "lines",
      "list",
      "maxh",
      "maxheight",
      "minh",
      "minheight",
      "n",
      "name",
      "ncl",
      "nclusters",
      "noprint",
      "ntick",
      "out",
      "pages",
      "pos",
      "root",
      "s",
      "sim",
      "similar",
      "sort",
      "spaces",
      "tc",
      "tickpos",
      "treechar",
      "vaxis",
      "vpages"
    ],
    TREESPLIT: [
      "assignmissing",
      "binmethod",
      "clustersplit",
      "cvcc",
      "cvcostcomplexity",
      "data",
      "inmodel",
      "interactionimp",
      "maxbranch",
      "maxdepth",
      "minleafsize",
      "minuseinsearch",
      "noprint",
      "nsurrogates",
      "numbin",
      "outmodel",
      "plots",
      "printtarget",
      "pruningtable",
      "rbaimp",
      "seed",
      "splitonce",
      "vii"
    ],
    TSCSREG: [
      "corr",
      "corrb",
      "corrout",
      "covb",
      "covout",
      "cs",
      "dasilva",
      "data",
      "fixone",
      "fixtwo",
      "fuller",
      "m",
      "noint",
      "nomean",
      "noprint",
      "outcorr",
      "outcov",
      "outest",
      "parks",
      "phi",
      "ranone",
      "rantwo",
      "rho",
      "singular",
      "ts",
      "var"
    ],
    TSCUSTINT: [
      "data",
      "intervalname",
      "nthreads"
    ],
    TSGLOBALRECON: [
      "nthreads"
    ],
    TSINFO: [
      "data",
      "nthreads",
      "outintervaldetails"
    ],
    TSMODEL: [
      "auxdata",
      "data",
      "inobj",
      "inscalar",
      "lead",
      "logcontrol",
      "out",
      "outarray",
      "outlog",
      "outobj",
      "outscalar",
      "outsum",
      "puttolog",
      "seasonality"
    ],
    TSMODREPO: [
      "forcechar",
      "inest",
      "maxerror",
      "modelrep",
      "modelrepository",
      "outfmsg",
      "outprocinfo",
      "rep",
      "repository",
      "varlen"
    ],
    TSNE: [
      "data",
      "learningrate",
      "maxiters",
      "ndimensions",
      "noprint",
      "nthreads",
      "perplexity"
    ],
    TSRECONCILE: [
      "aggdata",
      "aggregate",
      "alpha",
      "child",
      "clmethod",
      "data",
      "disaggregation",
      "disdata",
      "lockzero",
      "outfor",
      "parent",
      "sign",
      "weighted"
    ],
    TSSELECTLAG: [
      "correlationtype",
      "data",
      "maxlag",
      "minlag",
      "ndigits",
      "nthreads",
      "out",
      "outlag",
      "precision",
      "type"
    ],
    TTEST: [
      "alpha",
      "byvar",
      "ci",
      "cl",
      "cochran",
      "data",
      "dist",
      "h0",
      "nobyvar",
      "order",
      "plots",
      "side",
      "sided",
      "sides",
      "test",
      "tost"
    ],
    UCM: [
      "data",
      "noprint",
      "plots",
      "printall"
    ],
    UNIVARIATE: [
      "all",
      "alpha",
      "anno",
      "annotate",
      "cibasic",
      "cipctldf",
      "cipctlnormal",
      "ciquantdf",
      "ciquantnormal",
      "data",
      "def",
      "exclnpwgt",
      "exclnpwgts",
      "freq",
      "gout",
      "idout",
      "location",
      "loccount",
      "mode",
      "modes",
      "mu0",
      "nextrobs",
      "nextrval",
      "nobyplot",
      "noprint",
      "normal",
      "normaltest",
      "notabcontents",
      "novarcontents",
      "outtable",
      "pctldef",
      "plot",
      "plots",
      "plotsize",
      "robustscale",
      "round",
      "summarycontents",
      "trim",
      "trimmed",
      "vardef",
      "winsor",
      "winsorized"
    ],
    UPLOAD: [
      "after",
      "binary",
      "constraint",
      "data",
      "datecopy",
      "entrytype",
      "et",
      "etype",
      "extendsn",
      "gen",
      "in",
      "indd",
      "index",
      "infile",
      "inlib",
      "memtype",
      "mt",
      "mtype",
      "out",
      "outdd",
      "outfile",
      "outlib",
      "v6transport",
      "viewtodata",
      "xattr"
    ],
    VARCLUS: [
      "centroid",
      "corr",
      "cov",
      "covariance",
      "data",
      "hi",
      "hierarchy",
      "initial",
      "maxc",
      "maxclusters",
      "maxeigen",
      "maxiter",
      "maxsearch",
      "mg",
      "minc",
      "minclusters",
      "multiplegroup",
      "noint",
      "noprint",
      "outstat",
      "outtree",
      "percent",
      "plots",
      "proportion",
      "random",
      "short",
      "simple",
      "summary",
      "trace",
      "vardef"
    ],
    VARCOMP: [
      "data",
      "epsilon",
      "maxiter",
      "method"
    ],
    VARIMPUTE: [
      "data",
      "nthreads",
      "seed"
    ],
    VARIOGRAM: [
      "data",
      "noprint",
      "outa",
      "outacw",
      "outacweights",
      "outd",
      "outdist",
      "outdistance",
      "outp",
      "outpair",
      "outvar",
      "outvr",
      "plots"
    ],
    VARMAX: [
      "covout",
      "data",
      "outcov",
      "outest",
      "outstat",
      "plots"
    ],
    VARREDUCE: [
      "data",
      "matrix",
      "tech",
      "technique"
    ],
    X11: [
      "data",
      "noprint",
      "outextrap",
      "outspan",
      "outstb",
      "outtdr",
      "yraheadout"
    ],
    X12: [
      "auxdata",
      "data",
      "date",
      "datevar",
      "inevent",
      "interval",
      "mdlinfoin",
      "mdlinfoout",
      "noprint",
      "notrimmiss",
      "outstat",
      "periodogram",
      "plots",
      "seasons",
      "span",
      "spectrumseries",
      "start",
      "startdate"
    ],
    XSL: [
      "in",
      "out",
      "xsl",
      "xslt"
    ],
    GPRINT: [
      "ctext",
      "description",
      "fileref",
      "gout",
      "name",
      "nocc",
      "o"
    ],
    GKEYMAP: [
      "catalog",
      "data",
      "devmap",
      "keymap",
      "out"
    ],
    GTESTIT: [
      "gout",
      "pic"
    ],
    GAREABAR: [
      "annotate",
      "data",
      "gout"
    ],
    GIMPORT: [
      "fileref",
      "filetype",
      "format",
      "gout",
      "map"
    ],
    SGDESIGN: [
      "data",
      "description",
      "nocycleattrs",
      "sgd"
    ],
    PLOT: [
      "data",
      "formchar",
      "hpercent",
      "nolegend",
      "uniform",
      "vpercent"
    ],
    CHART: [
      "data",
      "formchar",
      "lpi"
    ],
    TIMEPLOT: [
      "data",
      "maxdec",
      "uniform"
    ],
    CALENDAR: [
      "data",
      "fill",
      "holidata",
      "legend",
      "missing",
      "schedule"
    ],
    FORMS: [
      "across",
      "between",
      "data",
      "down",
      "file",
      "lines",
      "skip",
      "width"
    ],
    EXPLODE: [],
    CONVERT: [
      "bmdp",
      "osiris",
      "out",
      "spss"
    ],
    DBF: [
      "data",
      "db2",
      "db3",
      "db4",
      "db5",
      "out"
    ],
    DBLOAD: [
      "create",
      "data",
      "dbms",
      "load"
    ],
    METADATA: [
      "header",
      "in",
      "out",
      "port",
      "repository",
      "server",
      "verbose"
    ],
    OLAP: [
      "cube",
      "data",
      "delete",
      "path",
      "update_display_names"
    ],
    SOAP: [
      "in",
      "out",
      "soapaction",
      "timeout",
      "url",
      "webpassword",
      "webusername"
    ],
    STP: [
      "context",
      "odsout",
      "program"
    ],
    PMENU: [
      "catalog"
    ],
    FSBROWSE: [
      "data",
      "screen"
    ],
    FSEDIT: [
      "data",
      "new",
      "screen"
    ],
    FSVIEW: [
      "data",
      "formula",
      "modify"
    ],
    PRODUCT_STATUS: [
      "detail"
    ],
    PRESENV: [
      "permcode",
      "sasautos",
      "show_comment"
    ],
    FORECAST: [
      "alpha",
      "data",
      "interval",
      "lead",
      "method",
      "out",
      "outest",
      "seasons",
      "trend"
    ],
    NLP: [
      "cov",
      "data",
      "maxiter",
      "outest",
      "tech"
    ],
    NETFLOW: [
      "arcdata",
      "arcout",
      "condata",
      "maximize",
      "nodedata",
      "nodeout"
    ],
    LP: [
      "data",
      "dualout",
      "maxit",
      "primalout",
      "sparsedata"
    ],
    INTPOINT: [
      "arcdata",
      "arcout",
      "condata",
      "conout",
      "nodedata"
    ],
    ISHIKAWA: [
      "data",
      "gout",
      "out"
    ],
    TCALIS: [
      "data",
      "method",
      "outstat"
    ],
    HPLSO: [
      "data",
      "maxeval",
      "maxtime"
    ],
    HPNLIN: [
      "data",
      "method",
      "outest"
    ],
    HPTMINE: [
      "data"
    ],
    HPTMSCORE: [
      "config",
      "data",
      "outdocpro",
      "svds",
      "svdu",
      "terms"
    ]
  }
};

// src/data/proc-options-overlay.json
var proc_options_overlay_default = {
  CONTENTS: ["position"],
  DATASETS: ["lib", "nolist", "kill"],
  COPY: [],
  CPORT: [],
  PRINT: ["split", "style", "su", "uniform"],
  SORT: ["nodup", "noduprecs", "noduplicates", "presorted", "tagsort"],
  TABULATE: ["style", "trap"],
  REPORT: [
    "center",
    "headline",
    "headskip",
    "list",
    "ls",
    "missing",
    "named",
    "nocenter",
    "noheader",
    "nowd",
    "nowindows",
    "out",
    "panels",
    "pcompress",
    "prompt",
    "ps",
    "report",
    "spanrows",
    "split",
    "style",
    "windows",
    "wrap"
  ],
  COMMENT: 'Hand-curated corrections/additions over pubsdata. Merged on top of the generated list: keys here are ADDED to the per-proc set. Remove a key by setting it to { "remove": true } (rare). Keep entries alphabetized by proc. Empty arrays are fine for docs.'
};

// src/analysis/proc-options.ts
var gen = proc_options_generated_default;
var UNION_OPTIONS = new Set(gen.union);
var ov = proc_options_overlay_default;
var MERGED = (() => {
  const m = /* @__PURE__ */ new Map();
  for (const [proc, keys] of Object.entries(gen.perProc)) {
    const set = new Set(keys.map((k) => k.toLowerCase()));
    m.set(proc.toUpperCase(), set);
  }
  for (const [key, val] of Object.entries(ov)) {
    if (key === "COMMENT" || typeof val === "string") continue;
    const proc = key.toUpperCase();
    const existing = m.get(proc) ?? /* @__PURE__ */ new Set();
    if (Array.isArray(val)) {
      for (const k of val) existing.add(k.toLowerCase());
    } else if (val && val.remove) {
    }
    m.set(proc, existing);
  }
  return m;
})();
function getValidOptionsForProc(procName) {
  return MERGED.get(procName.toUpperCase()) ?? /* @__PURE__ */ new Set();
}

// src/analysis/scope-tracker.ts
var ScopeTracker = class {
  declaredVars = /* @__PURE__ */ new Set();
  // all lowercase for case-insensitive lookup
  declareVar(name, _scope = "global") {
    this.declaredVars.add(name.toLowerCase());
  }
  declareParam(name) {
    this.declaredVars.add(name.toLowerCase());
  }
  declareGlobal(...names) {
    for (const name of names) {
      this.declaredVars.add(name.toLowerCase());
    }
  }
  declareLocal(...names) {
    for (const name of names) {
      this.declaredVars.add(name.toLowerCase());
    }
  }
  isDeclared(name) {
    return this.declaredVars.has(name.toLowerCase());
  }
  getDeclared() {
    return new Set(this.declaredVars);
  }
};

// src/catalog-provider.ts
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
var __dirname = path.dirname(fileURLToPath(import.meta.url));
function resolveDataRoot(override) {
  if (override) return override;
  const candidate = path.resolve(__dirname, "../src/data");
  if (fs.existsSync(candidate)) return candidate;
  return path.resolve(__dirname, "./data");
}
function readJSON(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}
function keywordList(file) {
  const kw = file?.Keywords?.Keyword;
  if (!kw) return [];
  return Array.isArray(kw) ? kw : [kw];
}
function cdataHelp(help) {
  if (typeof help === "string") return help;
  if (help && typeof help === "object" && "#cdata" in help) {
    const v = help["#cdata"];
    return typeof v === "string" ? v : "";
  }
  return "";
}
var cached = null;
function loadCatalogData(dataRootOverride) {
  if (cached && !dataRootOverride) return cached;
  const root = resolveDataRoot(dataRootOverride);
  const serverData = path.join(root, "server-data");
  const pubsdata = path.join(root, "pubsdata");
  const indexServerData = (rel) => {
    const file = readJSON(path.join(serverData, rel));
    const map = /* @__PURE__ */ new Map();
    for (const item of keywordList(file)) {
      const name = item.Name?.toUpperCase();
      if (name) map.set(name, cdataHelp(item.Help));
    }
    return map;
  };
  const pubsdataFunctions = /* @__PURE__ */ new Map();
  for (const rel of ["Functions/en/base.json", "Functions/en/macro.json"]) {
    const arr = readJSON(path.join(pubsdata, rel));
    for (const fn of arr) {
      const name = fn.name?.toUpperCase();
      if (name) pubsdataFunctions.set(name, fn);
    }
  }
  const pubsdataProcedures = /* @__PURE__ */ new Map();
  const procDir = path.join(pubsdata, "Procedures/en");
  if (fs.existsSync(procDir)) {
    for (const entry of fs.readdirSync(procDir)) {
      if (!entry.endsWith(".json")) continue;
      const doc = readJSON(path.join(procDir, entry));
      const name = doc.name?.toUpperCase();
      if (name) pubsdataProcedures.set(name, doc);
    }
  }
  const overlayProcPath = path.join(root, "procedures-overlay.json");
  if (fs.existsSync(overlayProcPath)) {
    const overlayProcs = readJSON(overlayProcPath);
    for (const doc of overlayProcs) {
      const name = doc.name?.toUpperCase();
      if (!name) continue;
      const existing = pubsdataProcedures.get(name);
      if (!existing) {
        pubsdataProcedures.set(name, doc);
      } else {
        const mergedStmts = [...existing.statements ?? []];
        const stmtMap = new Map(
          mergedStmts.map((s) => [(s.name ?? "").toUpperCase(), s])
        );
        for (const s of doc.statements ?? []) {
          const sk = (s.name ?? "").toUpperCase();
          if (!sk) continue;
          const curStmt = stmtMap.get(sk);
          if (!curStmt) {
            mergedStmts.push(s);
            stmtMap.set(sk, s);
          } else {
            const existingArgs = new Set(
              (curStmt.arguments ?? []).map((a) => (a.name ?? "").toUpperCase())
            );
            const mergedArgs = [...curStmt.arguments ?? []];
            for (const a of s.arguments ?? []) {
              const ak = (a.name ?? "").toUpperCase();
              if (ak && !existingArgs.has(ak)) {
                mergedArgs.push(a);
                existingArgs.add(ak);
              }
            }
            curStmt.arguments = mergedArgs;
          }
        }
        pubsdataProcedures.set(name, {
          ...existing,
          interactive: existing.interactive || doc.interactive,
          supportSiteInformation: existing.supportSiteInformation ?? doc.supportSiteInformation,
          statements: mergedStmts
        });
      }
    }
  }
  const pubsdataStatements = /* @__PURE__ */ new Map();
  for (const rel of [
    "Statements/en/datastep.json",
    "Statements/en/global.json",
    "Statements/en/macro.json",
    "Statements/en/standalone.json"
  ]) {
    const arr = readJSON(path.join(pubsdata, rel));
    for (const stmt of arr) {
      const name = stmt.name?.toUpperCase();
      if (name) pubsdataStatements.set(name, stmt);
    }
  }
  const parseOptionValues = (values, tooltips) => {
    if (!values) return [];
    const out = [];
    let i = 1;
    while (values[`@Value${i}`]) {
      const tip = tooltips?.[`@ToolTip${i}`];
      for (const raw of values[`@Value${i}`].split("|")) {
        const trimmed = raw.trim();
        if (trimmed) out.push({ name: trimmed, help: tip });
      }
      i++;
    }
    return out;
  };
  const parseServerOptionEntry = (primaryName, aliases, type, help, values, tooltips, subOpts) => ({
    name: primaryName,
    aliases,
    type,
    help: cdataHelp(help),
    values: parseOptionValues(values, tooltips),
    subOptions: subOpts ? subOpts.split("|").map((s) => s.trim()).filter(Boolean) : []
  });
  const indexStatementOptionsFile = (filePath) => {
    const file = readJSON(filePath);
    const map = /* @__PURE__ */ new Map();
    for (const item of keywordList(file)) {
      if (!item.Name) continue;
      const parts = item.Name.split("|").map((s) => s.trim()).filter(Boolean);
      if (parts.length === 0) continue;
      const primary = parts[0];
      const aliases = parts.slice(1);
      const entry = parseServerOptionEntry(
        primary,
        aliases,
        item.Type,
        item.Help,
        item.Values,
        item.ToolTips,
        item.SubOptionsKeywords
      );
      for (const p of parts) {
        const key = p.replace(/=+$/, "").toUpperCase();
        if (key && !map.has(key)) map.set(key, entry);
      }
    }
    return map;
  };
  const statementOptions = /* @__PURE__ */ new Map();
  const stmtDir = path.join(serverData, "Statements");
  if (fs.existsSync(stmtDir)) {
    for (const entry of fs.readdirSync(stmtDir)) {
      if (!entry.endsWith(".json")) continue;
      const stmtName = entry.replace(/\.json$/i, "").toUpperCase();
      statementOptions.set(stmtName, indexStatementOptionsFile(path.join(stmtDir, entry)));
    }
  }
  const loadServerDataProc = (fileName) => {
    const out = /* @__PURE__ */ new Map();
    const full = path.join(serverData, "Procedures", fileName);
    if (!fs.existsSync(full)) return out;
    const doc = readJSON(full);
    const rawStmts = doc?.Procedure?.ProcedureStatements?.ProcedureStatement;
    const stmts = !rawStmts ? [] : Array.isArray(rawStmts) ? rawStmts : [rawStmts];
    for (const s of stmts) {
      if (!s.StatementName) continue;
      const optMap = /* @__PURE__ */ new Map();
      const rawOpts = s.StatementOptions?.StatementOption;
      const opts = !rawOpts ? [] : Array.isArray(rawOpts) ? rawOpts : [rawOpts];
      for (const o of opts) {
        if (!o.StatementOptionName) continue;
        const parts = o.StatementOptionName.split("|").map((x) => x.trim()).filter(Boolean);
        if (parts.length === 0) continue;
        const entry = parseServerOptionEntry(
          parts[0],
          parts.slice(1),
          o.StatementOptionType,
          o.StatementOptionHelp,
          o.StatementOptionValues,
          o.StatementOptionToolTips,
          o.SubOptionsKeywords
        );
        for (const p of parts) {
          const key = p.replace(/=+$/, "").toUpperCase();
          if (key && !optMap.has(key)) optMap.set(key, entry);
        }
      }
      const stmtNames = s.StatementName.split("|").map((x) => x.trim()).filter(Boolean);
      for (const sn of stmtNames) {
        out.set(sn.toUpperCase(), {
          name: sn,
          help: cdataHelp(s.StatementHelp),
          options: optMap
        });
      }
    }
    return out;
  };
  const serverDataProcedures = /* @__PURE__ */ new Map();
  serverDataProcedures.set("DATA", loadServerDataProc("DATA.json"));
  serverDataProcedures.set("MACRO", loadServerDataProc("MACRO.json"));
  serverDataProcedures.set("ODS", loadServerDataProc("ODS.json"));
  serverDataProcedures.set("STATGRAPH", loadServerDataProc("STATGRAPH.json"));
  serverDataProcedures.set("DEFINE_TAGSET", loadServerDataProc("DEFINE_TAGSET.json"));
  serverDataProcedures.set("DEFINE_EVENT", loadServerDataProc("DEFINE_EVENT.json"));
  const indexServerDataSplit = (rel) => {
    const file = readJSON(path.join(serverData, rel));
    const map = /* @__PURE__ */ new Map();
    for (const item of keywordList(file)) {
      if (!item.Name) continue;
      const help = cdataHelp(item.Help);
      for (const part of item.Name.split("|")) {
        const key = part.trim().toUpperCase();
        if (key && !map.has(key)) map.set(key, help);
      }
    }
    return map;
  };
  const styleAttributes = indexStatementOptionsFile(
    path.join(serverData, "StyleAttributes.json")
  );
  const sasColors = [];
  const colorFile = readJSON(
    path.join(serverData, "SASColorValues.json")
  );
  if (colorFile?.Color?.Values) {
    for (const [k, raw] of Object.entries(colorFile.Color.Values)) {
      if (!k.startsWith("@Value") || typeof raw !== "string") continue;
      const eq = raw.indexOf("=");
      if (eq > 0) {
        sasColors.push({ name: raw.slice(0, eq).trim(), hex: raw.slice(eq + 1).trim() });
      } else {
        sasColors.push({ name: raw.trim(), hex: "" });
      }
    }
  }
  const macroDefOptions = indexStatementOptionsFile(
    path.join(serverData, "MacroDefinitionOptions.json")
  );
  const interactiveProcs = /* @__PURE__ */ new Set(["SQL", "GMAP"]);
  for (const [name, doc] of pubsdataProcedures) {
    if (doc.interactive) interactiveProcs.add(name);
  }
  const dataStepOptions = indexServerData("SASDataStepOptions.json");
  for (const [k, v] of indexServerData("SASDataStepOptions2.json")) {
    if (!dataStepOptions.has(k)) dataStepOptions.set(k, v);
  }
  const loadContextPrompts = (rel) => {
    const map = /* @__PURE__ */ new Map();
    const full = path.join(serverData, rel);
    if (!fs.existsSync(full)) return map;
    const raw = readJSON(full);
    const list = raw?.ContextPrompt?.Function;
    const arr = !list ? [] : Array.isArray(list) ? list : [list];
    for (const item of arr) {
      const rawName = typeof item.Name === "string" ? item.Name.trim() : "";
      if (!rawName) continue;
      const name = rawName.replace(/\*\d+$/, "");
      const key = name.toUpperCase();
      const definition = typeof item.Definition === "string" ? item.Definition : "";
      const parameters = [];
      for (let i = 1; i <= 25; i++) {
        const pName = item[`Parameter${i}`];
        if (typeof pName !== "string" || !pName.trim()) break;
        const pDesc = item[`Description${i}`];
        parameters.push({
          name: pName.trim(),
          description: typeof pDesc === "string" ? pDesc : ""
        });
      }
      const bucket = map.get(key) ?? [];
      bucket.push({ name, definition, parameters });
      map.set(key, bucket);
    }
    return map;
  };
  const sasContextPrompts = loadContextPrompts("SASContextPrompt.json");
  const ds2ContextPrompts = loadContextPrompts("DS2ContextPrompt.json");
  const hashPackageMethods = indexServerData("HashPackageMethods.json");
  const hashMethodDocs = /* @__PURE__ */ new Map();
  const javaobjMethods = /* @__PURE__ */ new Map();
  const ds2Functions = indexServerData("DS2Functions.json");
  const ds2Keywords = indexServerData("DS2Keywords.json");
  const callRoutines = indexServerData("SASCallRoutines.json");
  const extOverlayPath = path.join(root, "extensions-overlay.json");
  if (fs.existsSync(extOverlayPath)) {
    const ext = readJSON(extOverlayPath);
    for (const m of ext.hashMethods ?? []) {
      const k = m.name.toUpperCase();
      hashMethodDocs.set(k, { syntax: m.syntax, description: m.description });
      if (!hashPackageMethods.has(k)) {
        hashPackageMethods.set(k, `${m.description}
Syntax: ${m.syntax}`);
      }
    }
    for (const m of ext.javaobjMethods ?? []) {
      javaobjMethods.set(m.name.toUpperCase(), { syntax: m.syntax, description: m.description });
    }
    for (const f of ext.ds2Functions ?? []) {
      const k = f.name.toUpperCase();
      if (!ds2Functions.has(k)) {
        ds2Functions.set(k, `${f.description}
Syntax: ${f.syntax}`);
      }
    }
    for (const kw of ext.ds2Keywords ?? []) {
      const k = kw.name.toUpperCase();
      if (!ds2Keywords.has(k)) ds2Keywords.set(k, kw.description);
    }
    for (const cr of ext.callRoutines ?? []) {
      const k = cr.name.toUpperCase();
      if (!callRoutines.has(k)) {
        callRoutines.set(k, `${cr.description}
Syntax: ${cr.syntax}`);
      }
    }
  }
  const imlFunctions = /* @__PURE__ */ new Map();
  const imlCallRoutines = /* @__PURE__ */ new Map();
  const imlStatements = /* @__PURE__ */ new Map();
  const imlPath = path.join(root, "iml-catalog.json");
  if (fs.existsSync(imlPath)) {
    const iml = readJSON(imlPath);
    for (const f of iml.functions ?? []) {
      imlFunctions.set(f.name.toUpperCase(), { syntax: f.syntax, description: f.description });
    }
    for (const c of iml.callRoutines ?? []) {
      imlCallRoutines.set(c.name.toUpperCase(), { syntax: c.syntax, description: c.description });
    }
    for (const s of iml.statements ?? []) {
      imlStatements.set(s.name.toUpperCase(), s.description);
    }
  }
  const odsOptionsSuboptions = /* @__PURE__ */ new Map();
  const odsOverlayPath = path.join(root, "ods-suboptions-overlay.json");
  if (fs.existsSync(odsOverlayPath)) {
    const odsOv = readJSON(odsOverlayPath);
    const sdOds = serverDataProcedures.get("ODS") ?? /* @__PURE__ */ new Map();
    for (const dest of odsOv.destinations ?? []) {
      const key = `ODS ${dest.name.toUpperCase()}`;
      const existing = sdOds.get(key);
      const optMap = existing?.options ?? /* @__PURE__ */ new Map();
      for (const opt of dest.options ?? []) {
        const oKey = opt.name.replace(/=+$/, "").toUpperCase();
        if (oKey && !optMap.has(oKey)) {
          optMap.set(oKey, {
            name: opt.name,
            aliases: [],
            help: opt.description,
            values: [],
            subOptions: []
          });
        }
      }
      sdOds.set(key, {
        name: existing?.name ?? key,
        help: existing?.help || dest.description,
        options: optMap
      });
    }
    serverDataProcedures.set("ODS", sdOds);
    for (const [dest, opts] of Object.entries(odsOv.optionsSuboptions ?? {})) {
      odsOptionsSuboptions.set(dest.toUpperCase(), opts);
    }
  }
  const loaded = {
    procedures: indexServerData("SASProcedures.json"),
    functions: indexServerData("SASFunctions.json"),
    formats: indexServerData("SASFormats.json"),
    informats: indexServerData("SASInformats.json"),
    globalStatements: indexServerData("SASGlobalStatements.json"),
    dataStepStatements: indexServerData("SASDataStepStatements.json"),
    macroFunctions: indexServerData("SASMacroFunctions.json"),
    macroStatements: indexServerData("SASMacroStatements.json"),
    autocallMacros: indexServerData("SASAutocallMacros.json"),
    autoVariables: indexServerData("SASAutoVariables.json"),
    callRoutines,
    sqlKeywords: indexServerData("SQLKeywords.json"),
    globalProcedureStatements: indexServerData("SASGlobalProcedureStatements.json"),
    statisticsKeywords: indexServerData("StatisticsKeywords.json"),
    hashPackageMethods,
    hashMethodDocs,
    javaobjMethods,
    ds2Functions,
    ds2Keywords,
    sasContextPrompts,
    ds2ContextPrompts,
    imlFunctions,
    imlCallRoutines,
    imlStatements,
    odsOptionsSuboptions,
    armMacros: indexServerData("SASARMMacros.json"),
    macroDefOptions,
    odsTagsets: indexServerData("ODS_Tagsets.json"),
    styleAttributes,
    styleElements: indexServerData("StyleElements.json"),
    styleLocations: indexServerDataSplit("StyleLocations.json"),
    sasColors,
    statementOptions,
    serverDataProcedures,
    interactiveProcs,
    dataStepOptions,
    dataSetOptions: indexServerData("SASDataSetOptions.json"),
    pubsdataFunctions,
    pubsdataProcedures,
    pubsdataStatements
  };
  if (!dataRootOverride) cached = loaded;
  return loaded;
}
function argToParamInfo(arg) {
  const type = arg.type ?? (arg.dataTypes && arg.dataTypes[0]) ?? "any";
  return {
    name: arg.name ?? "argument",
    type,
    required: arg.optional === false
  };
}
function synthesizeFunctionEntry(name, data) {
  const upper = name.toUpperCase();
  const pub = data.pubsdataFunctions.get(upper);
  if (pub) {
    const params = (pub.syntax?.arguments ?? []).map(argToParamInfo);
    return {
      name: pub.name ?? upper,
      params,
      returnType: "any",
      description: pub.description ?? cdataHelp(pub.syntax?.help)
    };
  }
  const flatHelp = data.functions.get(upper);
  if (flatHelp) {
    return {
      name: upper,
      params: [],
      returnType: "any",
      // The flat catalog help often starts with a one-line summary; keep it
      // whole rather than truncating, so hover (Phase 2) can show full text.
      description: flatHelp
    };
  }
  return void 0;
}
function synthesizeProcEntry(name, data) {
  const upper = name.toUpperCase();
  const pub = data.pubsdataProcedures.get(upper);
  if (pub) {
    const stmts = pub.statements ?? [];
    const procHeader = stmts.find((s) => /PROC\b/i.test(s.name ?? ""));
    const description = procHeader?.description ?? stmts[0]?.description ?? "";
    const statements = stmts.map((s) => (s.name ?? "").replace(/^PROC\s+/i, "").trim()).filter((s) => s.length > 0);
    return {
      name: pub.name ?? upper,
      statements,
      description
    };
  }
  const flatHelp = data.procedures.get(upper);
  if (flatHelp) {
    return {
      name: upper,
      statements: [],
      description: flatHelp
    };
  }
  return void 0;
}
var mergedCache = null;
function buildCatalog(overlay, dataRootOverride) {
  if (mergedCache && !dataRootOverride) return mergedCache;
  const data = loadCatalogData(dataRootOverride);
  const seen = /* @__PURE__ */ new Set();
  const keywords = [];
  for (const kw of overlay.keywords) {
    const upper = kw.toUpperCase();
    if (!seen.has(upper)) {
      seen.add(upper);
      keywords.push(kw);
    }
  }
  const keywordSources = [
    data.globalStatements,
    data.dataStepStatements,
    data.sqlKeywords
  ];
  for (const src of keywordSources) {
    for (const name of src.keys()) {
      if (!seen.has(name)) {
        seen.add(name);
        keywords.push(name);
      }
    }
  }
  const procedures = { ...overlay.procedures };
  for (const name of data.pubsdataProcedures.keys()) {
    if (!(name in procedures)) {
      const synth = synthesizeProcEntry(name, data);
      if (synth) procedures[name] = synth;
    }
  }
  for (const name of data.procedures.keys()) {
    if (!(name in procedures)) {
      const synth = synthesizeProcEntry(name, data);
      if (synth) procedures[name] = synth;
    }
  }
  const functions = { ...overlay.functions };
  for (const name of data.pubsdataFunctions.keys()) {
    if (!(name in functions)) {
      const synth = synthesizeFunctionEntry(name, data);
      if (synth) functions[name] = synth;
    }
  }
  for (const name of data.functions.keys()) {
    if (!(name in functions)) {
      const synth = synthesizeFunctionEntry(name, data);
      if (synth) functions[name] = synth;
    }
  }
  const autoMacroVars = [
    ...overlay.autoMacroVars
  ];
  const autoSeen = new Set(
    overlay.autoMacroVars.map((v) => v.name.toUpperCase())
  );
  for (const [name, help] of data.autoVariables) {
    if (!autoSeen.has(name)) {
      autoSeen.add(name);
      const firstLine = help.split(/\r?\n/)[0]?.trim() || help;
      autoMacroVars.push({ name, description: firstLine });
    }
  }
  const merged = {
    keywords,
    procedures,
    functions,
    autoMacroVars
  };
  if (!dataRootOverride) mergedCache = merged;
  return merged;
}
function normalizeNumberedStatement(raw) {
  const upper = raw.trim().toUpperCase();
  const m = upper.match(/^(TITLE|FOOTNOTE|AXIS|LEGEND|PATTERN|SYMBOL)(\d+)$/);
  if (!m) return upper;
  const n = Number.parseInt(m[2], 10);
  const limits = {
    TITLE: 10,
    FOOTNOTE: 10,
    AXIS: 99,
    LEGEND: 99,
    PATTERN: 255,
    SYMBOL: 255
  };
  return n >= 1 && n <= limits[m[1]] ? m[1] : upper;
}
function findPubsdataStatement(procDoc, stmtName) {
  if (!procDoc?.statements) return void 0;
  const upper = stmtName.trim().toUpperCase();
  return procDoc.statements.find((s) => {
    if ((s.name ?? "").toUpperCase() === upper) return true;
    return (s.aliases ?? []).some((a) => a.toUpperCase() === upper);
  });
}
function findPubsdataArg(args, optionName) {
  if (!args) return void 0;
  const upper = optionName.replace(/=+$/, "").trim().toUpperCase();
  for (const arg of args) {
    if (!arg.placeholder) {
      const clean = (arg.name ?? "").replace(/=+$/, "").toUpperCase();
      if (clean === upper) return arg;
      if ((arg.aliases ?? []).some((a) => a.replace(/=+$/, "").toUpperCase() === upper)) {
        return arg;
      }
    }
    const nested = findPubsdataArg(arg.arguments, upper);
    if (nested) return nested;
  }
  return void 0;
}
function getProcStatementOptions(procName, stmtName, data) {
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  const procUpper = procName.toUpperCase();
  const stmtUpper = stmtName.toUpperCase();
  const pubProc = data.pubsdataProcedures.get(procUpper);
  const pubStmt = findPubsdataStatement(pubProc, stmtUpper);
  if (pubStmt?.arguments) {
    for (const arg of pubStmt.arguments) {
      if (arg.name && !arg.placeholder) {
        const key = arg.name.replace(/=+$/, "").toUpperCase();
        if (!seen.has(key)) {
          seen.add(key);
          out.push({ name: arg.name, description: arg.description ?? "", arg });
        }
      }
      for (const alias of arg.aliases ?? []) {
        const aKey = alias.replace(/=+$/, "").toUpperCase();
        if (aKey && !seen.has(aKey)) {
          seen.add(aKey);
          out.push({ name: alias, description: arg.description ?? "", isAlias: true, arg });
        }
      }
    }
  }
  const sdProc = data.serverDataProcedures.get(procUpper);
  const sdStmt = sdProc?.get(stmtUpper);
  if (sdStmt) {
    for (const [key, opt] of sdStmt.options) {
      if (!seen.has(key)) {
        seen.add(key);
        out.push({ name: opt.name, description: opt.help });
      }
    }
  }
  return out;
}
function getGlobalStatementOptions(stmtName, data) {
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  const upper = stmtName.toUpperCase();
  const pubStmt = data.pubsdataStatements.get(upper);
  if (pubStmt?.arguments) {
    for (const arg of pubStmt.arguments) {
      if (!arg.name || arg.placeholder) continue;
      const key = arg.name.replace(/=+$/, "").toUpperCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push({ name: arg.name, description: arg.description ?? "", pubArg: arg });
      }
    }
  }
  const sdMap = data.statementOptions.get(upper);
  if (sdMap) {
    for (const [key, entry] of sdMap) {
      if (!seen.has(key)) {
        seen.add(key);
        out.push({ name: entry.name, description: entry.help, serverEntry: entry });
      }
    }
  }
  return out;
}

// src/catalogs.ts
var MIC_KEYWORDS_OVERLAY = [
  "DATA",
  "PROC",
  "RUN",
  "QUIT",
  "SET",
  "MERGE",
  "UPDATE",
  "MODIFY",
  "BY",
  "WHERE",
  "IF",
  "THEN",
  "ELSE",
  "DO",
  "END",
  "ARRAY",
  "KEEP",
  "DROP",
  "RENAME",
  "RETAIN",
  "FORMAT",
  "INFORMAT",
  "LABEL",
  "LENGTH",
  "ATTRIB",
  "INPUT",
  "PUT",
  "RETURN",
  "OUTPUT",
  "DELETE",
  "SELECT",
  "WHEN",
  "OTHERWISE",
  "GOPTIONS",
  "OPTIONS",
  "LIBNAME",
  "FILENAME",
  "TITLE",
  "FOOTNOTE",
  "ODS",
  "INFILE",
  "CARDS",
  "DATALINES",
  "CALL",
  "MISSING",
  "STOP",
  "ABORT",
  "LIST",
  "FIRST",
  "LAST",
  "_ALL_",
  "_CHARACTER_",
  "_NUMERIC_",
  "_IN_",
  "_N_",
  "_ERROR_",
  "SUM",
  "OF",
  "NOT",
  "AND",
  "OR",
  "IN",
  "IS",
  "LIKE",
  "BETWEEN",
  "CONTAINS",
  "VAR",
  "CLASS",
  "MODEL",
  "TABLE",
  "CREATE",
  "ALTER",
  "INSERT",
  "FROM",
  "INTO",
  "VALUES",
  "VIEW",
  "CONNECT",
  "DISCONNECT",
  "EXECUTE",
  "RESET",
  "VALIDATE",
  "MEANS",
  "PRINT",
  "SORT",
  "TRANSPOSE",
  "FREQ",
  "TABULATE",
  "REG",
  "GLM",
  "MIXED",
  "SQL",
  "DATASETS",
  "CONTENTS",
  "EXPORT",
  "IMPORT",
  "REPORT",
  "GPLOT",
  "GCHART",
  "UNIVARIATE",
  "CORR",
  "COMPARE",
  "APPEND",
  "SURVEYMEANS",
  "SURVEYFREQ",
  "SURVEYREG",
  "SURVEYLOGISTIC",
  "LOGISTIC",
  "PHREG",
  "LIFETEST",
  "STANDARD",
  "RANK",
  "SCORE",
  "OPTLOAD"
];
var MIC_PROC_OVERLAY = {
  MEANS: {
    name: "MEANS",
    statements: ["VAR", "CLASS", "BY", "OUTPUT", "WAYS", "TYPES", "FREQ", "WEIGHT"],
    description: "Computes descriptive statistics (mean, std, min, max) for numeric variables"
  },
  PRINT: {
    name: "PRINT",
    statements: ["VAR", "WHERE", "BY", "SUM", "ID", "PAGEBY", "SUMBY", "TITLE"],
    description: "Prints observations from a SAS dataset in a formatted listing"
  },
  SORT: {
    name: "SORT",
    statements: ["BY", "WHERE", "OUT", "NODUPKEY", "NODUP", "DUPOUT"],
    description: "Sorts observations in a SAS dataset by one or more variables"
  },
  TRANSPOSE: {
    name: "TRANSPOSE",
    statements: ["VAR", "BY", "ID", "COPY", "PREFIX", "NAME", "LABEL"],
    description: "Transposes SAS datasets, converting observations to variables or vice versa"
  },
  FREQ: {
    name: "FREQ",
    statements: ["TABLES", "WEIGHT", "BY", "EXACT", "OUTPUT", "TEST"],
    description: "Computes frequency counts and cross-tabulations with chi-square tests"
  },
  TABULATE: {
    name: "TABULATE",
    statements: ["TABLE", "CLASS", "VAR", "BY", "FREQ", "WEIGHT", "KEYLABEL", "FORMAT"],
    description: "Produces summary tables with multidimensional data presentation"
  },
  REG: {
    name: "REG",
    statements: ["MODEL", "BY", "OUTPUT", "PLOT", "TEST", "RESTRICT", "WEIGHT", "ID"],
    description: "Performs linear regression analysis with diagnostic plots and statistics"
  },
  GLM: {
    name: "GLM",
    statements: ["MODEL", "CLASS", "BY", "MEANS", "LSMEANS", "CONTRAST", "ESTIMATE", "OUTPUT"],
    description: "General linear model for ANOVA, ANCOVA, and regression analysis"
  },
  MIXED: {
    name: "MIXED",
    statements: ["MODEL", "CLASS", "RANDOM", "REPEATED", "BY", "LSMEANS", "ESTIMATE", "CONTRAST"],
    description: "Fits linear mixed models with random and repeated effects"
  },
  SQL: {
    name: "SQL",
    statements: ["SELECT", "FROM", "WHERE", "GROUP BY", "HAVING", "ORDER BY", "CREATE", "JOIN"],
    description: "Executes SQL queries against SAS datasets for data manipulation"
  },
  DATASETS: {
    name: "DATASETS",
    statements: ["COPY", "DELETE", "CHANGE", "RENAME", "SAVE", "CONTENTS", "APPEND"],
    description: "Manages SAS datasets: copy, delete, rename, and list library members"
  },
  CONTENTS: {
    name: "CONTENTS",
    statements: ["DATA", "OUT", "SHORT", "POSITION", "NODS", "DIRECTORY"],
    description: "Displays metadata about SAS datasets: variables, formats, labels, and attributes"
  },
  EXPORT: {
    name: "EXPORT",
    statements: ["DATA", "OUTFILE", "DBMS", "REPLACE", "LABEL", "SHEET"],
    description: "Exports SAS datasets to external file formats (CSV, Excel, etc.)"
  },
  IMPORT: {
    name: "IMPORT",
    statements: ["DATAFILE", "OUT", "DBMS", "REPLACE", "GETNAMES", "SHEET", "RANGE"],
    description: "Imports external files (CSV, Excel, etc.) into SAS datasets"
  },
  REPORT: {
    name: "REPORT",
    statements: ["COLUMN", "DEFINE", "COMPUTE", "BREAK", "RBREAK", "WHERE", "BY"],
    description: "Produces detailed and summary reports with customizable layouts"
  },
  GPLOT: {
    name: "GPLOT",
    statements: ["PLOT", "PLOT2", "BY", "WHERE", "SYMBOL", "TITLE", "FOOTNOTE", "LABEL"],
    description: "Creates scatter plots and line plots using SAS/GRAPH"
  },
  GCHART: {
    name: "GCHART",
    statements: ["HBAR", "VBAR", "BLOCK", "PIE", "STAR", "BY", "WHERE", "PATTERN"],
    description: "Creates bar charts, pie charts, and block charts using SAS/GRAPH"
  },
  UNIVARIATE: {
    name: "UNIVARIATE",
    statements: ["VAR", "HISTOGRAM", "PROBPLOT", "QQPLOT", "BY", "CLASS", "FREQ", "WEIGHT"],
    description: "Computes detailed descriptive statistics and distributional plots"
  },
  CORR: {
    name: "CORR",
    statements: ["VAR", "WITH", "BY", "FREQ", "WEIGHT", "PARTIAL", "PLOT"],
    description: "Computes Pearson and Spearman correlation coefficients between variables"
  },
  LOGISTIC: {
    name: "LOGISTIC",
    statements: ["MODEL", "CLASS", "BY", "STRATA", "EXACT", "OUTPUT", "ROC", "UNITS"],
    description: "Fits logistic regression models for binary and ordinal response data"
  }
};
var MIC_FUNCTION_OVERLAY = {
  SUBSTR: {
    name: "SUBSTR",
    params: [
      { name: "string", type: "string", required: true },
      { name: "position", type: "number", required: true },
      { name: "length", type: "number", required: false }
    ],
    returnType: "string",
    description: "Extracts a substring from a character string"
  },
  SCAN: {
    name: "SCAN",
    params: [
      { name: "string", type: "string", required: true },
      { name: "count", type: "number", required: true },
      { name: "delimiters", type: "string", required: false }
    ],
    returnType: "string",
    description: "Returns the nth word from a character string"
  },
  TRIM: {
    name: "TRIM",
    params: [{ name: "string", type: "string", required: true }],
    returnType: "string",
    description: "Removes trailing blanks from a character string"
  },
  LEFT: {
    name: "LEFT",
    params: [{ name: "string", type: "string", required: true }],
    returnType: "string",
    description: "Left-aligns a character string by removing leading blanks"
  },
  RIGHT: {
    name: "RIGHT",
    params: [{ name: "string", type: "string", required: true }],
    returnType: "string",
    description: "Right-aligns a character string by removing trailing blanks"
  },
  COMPRESS: {
    name: "COMPRESS",
    params: [
      { name: "source", type: "string", required: true },
      { name: "characters", type: "string", required: false },
      { name: "modifiers", type: "string", required: false }
    ],
    returnType: "string",
    description: "Removes specified characters from a character string"
  },
  COMPBL: {
    name: "COMPBL",
    params: [{ name: "source", type: "string", required: true }],
    returnType: "string",
    description: "Replaces multiple blanks with a single blank in a character string"
  },
  UPCASE: {
    name: "UPCASE",
    params: [{ name: "string", type: "string", required: true }],
    returnType: "string",
    description: "Converts all letters in a character string to uppercase"
  },
  LOWCASE: {
    name: "LOWCASE",
    params: [{ name: "string", type: "string", required: true }],
    returnType: "string",
    description: "Converts all letters in a character string to lowercase"
  },
  PROPCASE: {
    name: "PROPCASE",
    params: [
      { name: "string", type: "string", required: true },
      { name: "delimiters", type: "string", required: false }
    ],
    returnType: "string",
    description: "Converts a character string to proper case (first letter capitalized)"
  },
  CAT: {
    name: "CAT",
    params: [
      { name: "string1", type: "string", required: true },
      { name: "string2", type: "string", required: true }
    ],
    returnType: "string",
    description: "Concatenates character strings without removing trailing blanks"
  },
  CATS: {
    name: "CATS",
    params: [
      { name: "string1", type: "string", required: true },
      { name: "string2", type: "string", required: true }
    ],
    returnType: "string",
    description: "Concatenates character strings after stripping trailing and leading blanks"
  },
  CATT: {
    name: "CATT",
    params: [
      { name: "string1", type: "string", required: true },
      { name: "string2", type: "string", required: true }
    ],
    returnType: "string",
    description: "Concatenates character strings after removing trailing blanks"
  },
  CATX: {
    name: "CATX",
    params: [
      { name: "delimiter", type: "string", required: true },
      { name: "string1", type: "string", required: true },
      { name: "string2", type: "string", required: true }
    ],
    returnType: "string",
    description: "Concatenates character strings with a delimiter, stripping leading/trailing blanks"
  },
  LENGTH: {
    name: "LENGTH",
    params: [{ name: "string", type: "string", required: true }],
    returnType: "number",
    description: "Returns the length of a character string, excluding trailing blanks"
  },
  LENGTHN: {
    name: "LENGTHN",
    params: [{ name: "string", type: "string", required: true }],
    returnType: "number",
    description: "Returns the length of a character string, including trailing blanks"
  },
  FIND: {
    name: "FIND",
    params: [
      { name: "string", type: "string", required: true },
      { name: "substring", type: "string", required: true },
      { name: "modifiers", type: "string", required: false },
      { name: "startpos", type: "number", required: false }
    ],
    returnType: "number",
    description: "Searches for a substring within a string and returns its position"
  },
  INDEX: {
    name: "INDEX",
    params: [
      { name: "source", type: "string", required: true },
      { name: "target", type: "string", required: true }
    ],
    returnType: "number",
    description: "Returns the starting position of the first occurrence of a substring"
  },
  VERIFY: {
    name: "VERIFY",
    params: [
      { name: "source", type: "string", required: true },
      { name: "verifylist", type: "string", required: true }
    ],
    returnType: "number",
    description: "Returns the position of the first character not in the verify list"
  },
  REPEAT: {
    name: "REPEAT",
    params: [
      { name: "string", type: "string", required: true },
      { name: "n", type: "number", required: true }
    ],
    returnType: "string",
    description: "Repeats a character string n times"
  },
  REVERSE: {
    name: "REVERSE",
    params: [{ name: "string", type: "string", required: true }],
    returnType: "string",
    description: "Reverses a character string"
  },
  TRANSLATE: {
    name: "TRANSLATE",
    params: [
      { name: "source", type: "string", required: true },
      { name: "to", type: "string", required: true },
      { name: "from", type: "string", required: true }
    ],
    returnType: "string",
    description: "Replaces specific characters in a character string"
  },
  TRANWRD: {
    name: "TRANWRD",
    params: [
      { name: "source", type: "string", required: true },
      { name: "target", type: "string", required: true },
      { name: "replacement", type: "string", required: true }
    ],
    returnType: "string",
    description: "Replaces all occurrences of a substring with another substring"
  },
  INPUT: {
    name: "INPUT",
    params: [
      { name: "source", type: "string", required: true },
      { name: "informat", type: "string", required: true }
    ],
    returnType: "any",
    description: "Converts a character string to a different type using an informat"
  },
  PUT: {
    name: "PUT",
    params: [
      { name: "source", type: "any", required: true },
      { name: "format", type: "string", required: true }
    ],
    returnType: "string",
    description: "Converts a value to a character string using a format"
  },
  ABS: {
    name: "ABS",
    params: [{ name: "argument", type: "number", required: true }],
    returnType: "number",
    description: "Returns the absolute value of a numeric value"
  },
  INT: {
    name: "INT",
    params: [{ name: "argument", type: "number", required: true }],
    returnType: "number",
    description: "Returns the integer portion of a numeric value"
  },
  ROUND: {
    name: "ROUND",
    params: [
      { name: "argument", type: "number", required: true },
      { name: "roundingunit", type: "number", required: false }
    ],
    returnType: "number",
    description: "Rounds a numeric value to the nearest specified unit"
  },
  FLOOR: {
    name: "FLOOR",
    params: [{ name: "argument", type: "number", required: true }],
    returnType: "number",
    description: "Returns the largest integer less than or equal to a numeric value"
  },
  CEIL: {
    name: "CEIL",
    params: [{ name: "argument", type: "number", required: true }],
    returnType: "number",
    description: "Returns the smallest integer greater than or equal to a numeric value"
  },
  LOG: {
    name: "LOG",
    params: [{ name: "argument", type: "number", required: true }],
    returnType: "number",
    description: "Returns the natural logarithm (base e) of a numeric value"
  },
  LOG10: {
    name: "LOG10",
    params: [{ name: "argument", type: "number", required: true }],
    returnType: "number",
    description: "Returns the common logarithm (base 10) of a numeric value"
  },
  EXP: {
    name: "EXP",
    params: [{ name: "argument", type: "number", required: true }],
    returnType: "number",
    description: "Returns the value of the exponential function (e raised to a power)"
  },
  SQRT: {
    name: "SQRT",
    params: [{ name: "argument", type: "number", required: true }],
    returnType: "number",
    description: "Returns the square root of a numeric value"
  },
  MAX: {
    name: "MAX",
    params: [
      { name: "value1", type: "number", required: true },
      { name: "value2", type: "number", required: true }
    ],
    returnType: "number",
    description: "Returns the largest of one or more numeric values"
  },
  MIN: {
    name: "MIN",
    params: [
      { name: "value1", type: "number", required: true },
      { name: "value2", type: "number", required: true }
    ],
    returnType: "number",
    description: "Returns the smallest of one or more numeric values"
  },
  SUM: {
    name: "SUM",
    params: [
      { name: "argument", type: "number", required: true }
    ],
    returnType: "number",
    description: "Returns the sum of non-missing numeric values"
  },
  MEAN: {
    name: "MEAN",
    params: [
      { name: "argument", type: "number", required: true }
    ],
    returnType: "number",
    description: "Returns the arithmetic mean of non-missing numeric values"
  },
  STD: {
    name: "STD",
    params: [
      { name: "argument", type: "number", required: true }
    ],
    returnType: "number",
    description: "Returns the standard deviation of non-missing numeric values"
  },
  VAR: {
    name: "VAR",
    params: [
      { name: "argument", type: "number", required: true }
    ],
    returnType: "number",
    description: "Returns the variance of non-missing numeric values"
  },
  N: {
    name: "N",
    params: [
      { name: "argument", type: "any", required: true }
    ],
    returnType: "number",
    description: "Returns the number of non-missing numeric values"
  },
  NMISS: {
    name: "NMISS",
    params: [
      { name: "argument", type: "any", required: true }
    ],
    returnType: "number",
    description: "Returns the number of missing numeric values"
  },
  LAG: {
    name: "LAG",
    params: [{ name: "argument", type: "any", required: true }],
    returnType: "any",
    description: "Returns the value of the argument from the previous observation"
  },
  DIF: {
    name: "DIF",
    params: [{ name: "argument", type: "number", required: true }],
    returnType: "number",
    description: "Returns the difference between the current and previous value"
  },
  TODAY: {
    name: "TODAY",
    params: [],
    returnType: "number",
    description: "Returns the current date as a SAS date value"
  },
  DATE: {
    name: "DATE",
    params: [],
    returnType: "number",
    description: "Returns the current date as a SAS date value"
  },
  TIME: {
    name: "TIME",
    params: [],
    returnType: "number",
    description: "Returns the current time of day as a SAS time value"
  },
  DATETIME: {
    name: "DATETIME",
    params: [],
    returnType: "number",
    description: "Returns the current date and time as a SAS datetime value"
  },
  DATEPART: {
    name: "DATEPART",
    params: [{ name: "datetime", type: "number", required: true }],
    returnType: "number",
    description: "Extracts the date portion from a SAS datetime value"
  },
  TIMEPART: {
    name: "TIMEPART",
    params: [{ name: "datetime", type: "number", required: true }],
    returnType: "number",
    description: "Extracts the time portion from a SAS datetime value"
  },
  YEAR: {
    name: "YEAR",
    params: [{ name: "date", type: "number", required: true }],
    returnType: "number",
    description: "Extracts the year from a SAS date value"
  },
  MONTH: {
    name: "MONTH",
    params: [{ name: "date", type: "number", required: true }],
    returnType: "number",
    description: "Extracts the month from a SAS date value"
  },
  DAY: {
    name: "DAY",
    params: [{ name: "date", type: "number", required: true }],
    returnType: "number",
    description: "Extracts the day of the month from a SAS date value"
  },
  HOUR: {
    name: "HOUR",
    params: [{ name: "time", type: "number", required: true }],
    returnType: "number",
    description: "Extracts the hour from a SAS time or datetime value"
  },
  MINUTE: {
    name: "MINUTE",
    params: [{ name: "time", type: "number", required: true }],
    returnType: "number",
    description: "Extracts the minute from a SAS time or datetime value"
  },
  SECOND: {
    name: "SECOND",
    params: [{ name: "time", type: "number", required: true }],
    returnType: "number",
    description: "Extracts the second from a SAS time or datetime value"
  },
  QTR: {
    name: "QTR",
    params: [{ name: "date", type: "number", required: true }],
    returnType: "number",
    description: "Returns the quarter of the year (1-4) from a SAS date value"
  },
  WEEKDAY: {
    name: "WEEKDAY",
    params: [{ name: "date", type: "number", required: true }],
    returnType: "number",
    description: "Returns the day of the week (1=Sunday to 7=Saturday) from a SAS date value"
  },
  MDY: {
    name: "MDY",
    params: [
      { name: "month", type: "number", required: true },
      { name: "day", type: "number", required: true },
      { name: "year", type: "number", required: true }
    ],
    returnType: "number",
    description: "Returns a SAS date value from month, day, and year values"
  },
  HMS: {
    name: "HMS",
    params: [
      { name: "hour", type: "number", required: true },
      { name: "minute", type: "number", required: true },
      { name: "second", type: "number", required: true }
    ],
    returnType: "number",
    description: "Returns a SAS time value from hour, minute, and second values"
  },
  DHMS: {
    name: "DHMS",
    params: [
      { name: "date", type: "number", required: true },
      { name: "hour", type: "number", required: true },
      { name: "minute", type: "number", required: true },
      { name: "second", type: "number", required: true }
    ],
    returnType: "number",
    description: "Returns a SAS datetime value from date, hour, minute, and second"
  },
  YYQ: {
    name: "YYQ",
    params: [
      { name: "year", type: "number", required: true },
      { name: "quarter", type: "number", required: true }
    ],
    returnType: "number",
    description: "Returns a SAS date value for the first day of the specified quarter"
  },
  INTNX: {
    name: "INTNX",
    params: [
      { name: "interval", type: "string", required: true },
      { name: "start", type: "number", required: true },
      { name: "increment", type: "number", required: true },
      { name: "alignment", type: "string", required: false }
    ],
    returnType: "number",
    description: "Advances a date or time value by a given interval"
  },
  INTCK: {
    name: "INTCK",
    params: [
      { name: "interval", type: "string", required: true },
      { name: "start", type: "number", required: true },
      { name: "end", type: "number", required: true },
      { name: "method", type: "string", required: false }
    ],
    returnType: "number",
    description: "Returns the number of intervals between two date or time values"
  },
  COALESCE: {
    name: "COALESCE",
    params: [
      { name: "argument1", type: "any", required: true },
      { name: "argument2", type: "any", required: false }
    ],
    returnType: "any",
    description: "Returns the first non-missing value from a list of arguments"
  },
  MISSING: {
    name: "MISSING",
    params: [{ name: "argument", type: "any", required: true }],
    returnType: "boolean",
    description: "Returns true if the argument contains a missing value"
  },
  NOTNULL: {
    name: "NOTNULL",
    params: [{ name: "argument", type: "any", required: true }],
    returnType: "boolean",
    description: "Returns true if the argument does not contain a null or missing value"
  },
  IFC: {
    name: "IFC",
    params: [
      { name: "condition", type: "boolean", required: true },
      { name: "trueValue", type: "string", required: true },
      { name: "falseValue", type: "string", required: true }
    ],
    returnType: "string",
    description: "Returns a character value based on whether a condition is true or false"
  },
  IFN: {
    name: "IFN",
    params: [
      { name: "condition", type: "boolean", required: true },
      { name: "trueValue", type: "number", required: true },
      { name: "falseValue", type: "number", required: true }
    ],
    returnType: "number",
    description: "Returns a numeric value based on whether a condition is true or false"
  },
  CHOOSE: {
    name: "CHOOSE",
    params: [
      { name: "index", type: "number", required: true },
      { name: "value1", type: "any", required: true },
      { name: "value2", type: "any", required: false }
    ],
    returnType: "any",
    description: "Returns a value from a list based on an index number"
  },
  RANUNI: {
    name: "RANUNI",
    params: [{ name: "seed", type: "number", required: true }],
    returnType: "number",
    description: "Generates a random number from a uniform distribution"
  },
  RANNOR: {
    name: "RANNOR",
    params: [{ name: "seed", type: "number", required: true }],
    returnType: "number",
    description: "Generates a random number from a normal distribution"
  },
  NORMAL: {
    name: "NORMAL",
    params: [{ name: "seed", type: "number", required: true }],
    returnType: "number",
    description: "Generates a random number from a standard normal distribution"
  },
  UNIFORM: {
    name: "UNIFORM",
    params: [{ name: "seed", type: "number", required: true }],
    returnType: "number",
    description: "Generates a random number from a uniform distribution"
  },
  PROBNORM: {
    name: "PROBNORM",
    params: [{ name: "x", type: "number", required: true }],
    returnType: "number",
    description: "Returns the probability from the standard normal distribution"
  },
  PROBT: {
    name: "PROBT",
    params: [
      { name: "t", type: "number", required: true },
      { name: "df", type: "number", required: true }
    ],
    returnType: "number",
    description: "Returns the probability from the Student t distribution"
  },
  PROBCHI: {
    name: "PROBCHI",
    params: [
      { name: "x", type: "number", required: true },
      { name: "df", type: "number", required: true }
    ],
    returnType: "number",
    description: "Returns the probability from the chi-squared distribution"
  },
  PROBF: {
    name: "PROBF",
    params: [
      { name: "x", type: "number", required: true },
      { name: "ndf", type: "number", required: true },
      { name: "ddf", type: "number", required: true }
    ],
    returnType: "number",
    description: "Returns the probability from the F distribution"
  },
  CDF: {
    name: "CDF",
    params: [
      { name: "distribution", type: "string", required: true },
      { name: "quantile", type: "number", required: true }
    ],
    returnType: "number",
    description: "Returns the cumulative distribution function value for a distribution"
  },
  PDF: {
    name: "PDF",
    params: [
      { name: "distribution", type: "string", required: true },
      { name: "x", type: "number", required: true }
    ],
    returnType: "number",
    description: "Returns the probability density function value for a distribution"
  },
  QUANTILE: {
    name: "QUANTILE",
    params: [
      { name: "distribution", type: "string", required: true },
      { name: "probability", type: "number", required: true }
    ],
    returnType: "number",
    description: "Returns the quantile from a distribution for a given probability"
  },
  VTYPE: {
    name: "VTYPE",
    params: [{ name: "variable", type: "any", required: true }],
    returnType: "string",
    description: "Returns the type (C or N) of a SAS dataset variable"
  },
  VLENGTH: {
    name: "VLENGTH",
    params: [{ name: "variable", type: "any", required: true }],
    returnType: "number",
    description: "Returns the length of a SAS dataset variable"
  },
  VNAME: {
    name: "VNAME",
    params: [{ name: "variable", type: "any", required: true }],
    returnType: "string",
    description: "Returns the name of a SAS dataset variable"
  },
  GETVARC: {
    name: "GETVARC",
    params: [
      { name: "dsid", type: "number", required: true },
      { name: "varnum", type: "number", required: true }
    ],
    returnType: "string",
    description: "Returns the value of a character variable from an open SAS dataset"
  },
  GETVARN: {
    name: "GETVARN",
    params: [
      { name: "dsid", type: "number", required: true },
      { name: "varnum", type: "number", required: true }
    ],
    returnType: "number",
    description: "Returns the value of a numeric variable from an open SAS dataset"
  },
  OPEN: {
    name: "OPEN",
    params: [{ name: "dataset", type: "string", required: true }],
    returnType: "number",
    description: "Opens a SAS dataset and returns a dataset identifier"
  },
  CLOSE: {
    name: "CLOSE",
    params: [{ name: "dsid", type: "number", required: true }],
    returnType: "number",
    description: "Closes an open SAS dataset"
  },
  FETCH: {
    name: "FETCH",
    params: [{ name: "dsid", type: "number", required: true }],
    returnType: "number",
    description: "Reads the next observation from an open SAS dataset"
  },
  FETCHOBS: {
    name: "FETCHOBS",
    params: [
      { name: "dsid", type: "number", required: true },
      { name: "obsnum", type: "number", required: true }
    ],
    returnType: "number",
    description: "Reads a specific observation by number from an open SAS dataset"
  },
  ATTRN: {
    name: "ATTRN",
    params: [
      { name: "dsid", type: "number", required: true },
      { name: "attribute", type: "string", required: true }
    ],
    returnType: "number",
    description: "Returns the value of a numeric attribute of an open SAS dataset"
  },
  VARNUM: {
    name: "VARNUM",
    params: [
      { name: "dsid", type: "number", required: true },
      { name: "varname", type: "string", required: true }
    ],
    returnType: "number",
    description: "Returns the variable number for a variable name in an open SAS dataset"
  },
  SYSMSG: {
    name: "SYSMSG",
    params: [],
    returnType: "string",
    description: "Returns the error message from the last SAS dataset function"
  },
  SYSRC: {
    name: "SYSRC",
    params: [],
    returnType: "number",
    description: "Returns the return code from the last SAS dataset function"
  },
  SYMGET: {
    name: "SYMGET",
    params: [{ name: "name", type: "string", required: true }],
    returnType: "string",
    description: "Returns the value of a macro variable during DATA step execution"
  },
  SYMPUT: {
    name: "SYMPUT",
    params: [
      { name: "name", type: "string", required: true },
      { name: "value", type: "any", required: true }
    ],
    returnType: "void",
    description: "Assigns a value to a macro variable during DATA step execution"
  },
  RESOLVE: {
    name: "RESOLVE",
    params: [{ name: "argument", type: "string", required: true }],
    returnType: "string",
    description: "Resolves a macro expression and returns the resulting text"
  },
  EXECUTE: {
    name: "EXECUTE",
    params: [{ name: "argument", type: "string", required: true }],
    returnType: "void",
    description: "Executes a macro expression during DATA step execution"
  }
};
var MIC_AUTO_MACRO_VARS_OVERLAY = [
  { name: "SYSDATE", description: "Current date as DDMMMYY (e.g., 26APR26)" },
  { name: "SYSDATE9", description: "Current date as DDMMMYYYY (e.g., 26APR2026)" },
  { name: "SYSTIME", description: "Current time as HH:MM" },
  { name: "SYSDAY", description: "Current day of the week as a name" },
  { name: "SYSERR", description: "Return code from the last DATA or PROC step" },
  { name: "SYSLAST", description: "Name of the most recently created SAS dataset" },
  { name: "SYSMSG", description: "Message from the last SAS/CONNECT operation" },
  { name: "SYSPARM", description: "Value specified in the SYSPARM= system option" },
  { name: "SYSRC", description: "Return code from a macro RETURN statement" },
  { name: "SYSSCP", description: "Abbreviation for the operating system" },
  { name: "SYSVER", description: "Version and release number of SAS software" },
  { name: "SYSAUTOREVAL", description: "Indicates automatic macro variable re-evaluation" },
  { name: "SYSINFO", description: "Return code from PROC COMPARE" },
  { name: "SYSJOBID", description: "Identifier for the current SAS session or job" },
  { name: "SYSPROCESSID", description: "Unique identifier for the current SAS process" },
  { name: "SYSPROCESSNAME", description: "Name of the current SAS process" },
  { name: "SYSMACRONAME", description: "Name of the currently executing macro" },
  { name: "SYSSCPENGINIT", description: "Whether engine initialization scripts were run" },
  { name: "SYSCC", description: "Overall condition code for the SAS session" },
  { name: "SYSENCODING", description: "Current session encoding value" },
  { name: "SYSERRCNT", description: "Count of errors in the current SAS session" },
  { name: "SYSFILRC", description: "Return code from the last FILENAME statement" },
  { name: "SYSINDEX", description: "Number of macro iterations in the current session" },
  { name: "SYSLIBRC", description: "Return code from the last LIBNAME statement" },
  { name: "SYSLOGAPPLNAME", description: "Application name for the SAS log" },
  { name: "SYSMENVIRONMENT", description: "SAS execution environment (FORE or BACK)" },
  { name: "SYSNCPU", description: "Number of available CPUs" },
  { name: "SYSPROCESSMODE", description: "Mode of the current SAS process" },
  { name: "SYSSITE", description: "Site number for the SAS installation" },
  { name: "SYSSIZEOFPTR", description: "Size of a pointer in bytes for the SAS session" },
  { name: "SYSNOBS", description: "Number of observations in the most recently processed dataset" },
  { name: "SYSPBUFF", description: "Text of parameter values supplied to a macro defined with / PARMBUFF" },
  { name: "SQLOBS", description: "Number of rows processed by the previous PROC SQL statement" },
  { name: "SQLRC", description: "Return code from the previous PROC SQL statement" },
  { name: "SQLOOPS", description: "Number of iterations performed in the inner loop of a PROC SQL query" },
  { name: "SQLXOBS", description: "Number of DBMS rows processed by a PROC SQL pass-through query" },
  { name: "SYSERRORTEXT", description: "Text of the last error message generated in the SAS log" },
  { name: "SYSWARNINGTEXT", description: "Text of the last warning message generated in the SAS log" },
  { name: "SYSDSN", description: "Library and member name of the most recently created dataset" },
  { name: "SYSUSERID", description: "User ID or login of the current SAS process" },
  { name: "SYSVLONG", description: "Full release number and maintenance level of SAS" },
  { name: "SYSVLONG4", description: "Release number of SAS with a four-digit year" },
  { name: "SYSSCPL", description: "Name of the host operating environment" },
  { name: "SYSHOSTNAME", description: "Host name of the computer running SAS" },
  { name: "SYSENV", description: "Execution mode indicator (FORE or BACK)" },
  { name: "SYSENDIAN", description: "Byte ordering of the host platform (LITTLE or BIG)" },
  { name: "SYSMAXLONG", description: "Largest signed 4-byte integer supported on the host" },
  { name: "SYSPROCNAME", description: "Name of the procedure currently executing" },
  { name: "SYSSTARTID", description: "ID generated by the STARTSAS statement" },
  { name: "SYSSTARTNAME", description: "Name of the session started by STARTSAS" },
  { name: "SYSDBRC", description: "Return code from the last DBMS operation" },
  { name: "SYSDBMSG", description: "Error message from the last DBMS operation" },
  { name: "SYSBUFFR", description: "Text entered in response to a %INPUT statement" },
  { name: "SYSCMD", description: "Last unrecognized command from the command line" },
  { name: "SYSDEVIC", description: "Name of the current graphics device" }
];
var __merged = buildCatalog({
  keywords: MIC_KEYWORDS_OVERLAY,
  procedures: MIC_PROC_OVERLAY,
  functions: MIC_FUNCTION_OVERLAY,
  autoMacroVars: MIC_AUTO_MACRO_VARS_OVERLAY
});
var SAS_KEYWORDS = __merged.keywords;
var PROC_CATALOG = __merged.procedures;
var FUNCTION_CATALOG = __merged.functions;
var AUTO_MACRO_VARS = __merged.autoMacroVars;

// src/semantic-linter.ts
var WARNING = 2;
function findProcOptionKeyNodes(node) {
  const out = [];
  const walk = (n) => {
    if (n.type === NODE_TYPES.data_set_option || n.type === NODE_TYPES.style_override_block) return;
    if (n.type === NODE_TYPES.proc_option_key) {
      out.push(n);
      return;
    }
    for (const c of n.children) walk(c);
  };
  walk(node);
  return out;
}
function inferProcNameFromStep(node) {
  const m = node.type.match(/^proc_(.+)_step$/);
  return m ? m[1] : "";
}
function getInnerProcStep(procStep) {
  return procStep.children.find((c) => /^proc_.+_step$/.test(c.type)) ?? procStep;
}
function stripQuotes(raw) {
  const t = raw.trim();
  if (t.length >= 2 && (t.startsWith("'") && t.endsWith("'") || t.startsWith('"') && t.endsWith('"'))) {
    const q = t[0];
    return t.slice(1, -1).replace(new RegExp(q + q, "g"), q);
  }
  return t;
}
function isIndirectOrSpacedMacroRef(ref) {
  const trimmed = ref.text.trim();
  if (!/^&+[a-zA-Z_]/.test(trimmed)) return true;
  if (trimmed.startsWith("&&")) return true;
  return false;
}
function extractCallArgs(callNode) {
  const args = [];
  let inParens = false;
  let current = [];
  for (const child of callNode.children) {
    if (child.type === "(") {
      inParens = true;
      continue;
    }
    if (child.type === ")") {
      if (current.length > 0 || args.length > 0) args.push(current);
      break;
    }
    if (!inParens) continue;
    if (child.type === ",") {
      args.push(current);
      current = [];
    } else {
      current.push(child);
    }
  }
  return args;
}
function collectDeclarations(container, scope, globalScope, isGlobalContainer) {
  walkExcludingNestedMacros(container, (node) => {
    if (node.type === NODE_TYPES.macro_let_statement) {
      const nameNode = node.childForFieldName("name");
      if (nameNode) scope.declareVar(nameNode.text);
      return;
    }
    if (node.type === NODE_TYPES.macro_local_statement) {
      for (const child of node.children) {
        if (child.type === NODE_TYPES.identifier) scope.declareLocal(child.text);
      }
      return;
    }
    if (node.type === NODE_TYPES.macro_global_statement) {
      for (const child of node.children) {
        if (child.type === NODE_TYPES.identifier) {
          scope.declareGlobal(child.text);
          globalScope.declareGlobal(child.text);
        }
      }
      return;
    }
    if (node.type === NODE_TYPES.macro_do_block) {
      for (let i = 0; i < node.children.length - 1; i++) {
        if (node.children[i].type === NODE_TYPES.identifier && node.children[i + 1].type === "=") {
          scope.declareVar(node.children[i].text);
          break;
        }
      }
      return;
    }
    if (node.type === NODE_TYPES.sql_into_clause) {
      const children = node.children;
      for (let i = 0; i < children.length - 1; i++) {
        if (children[i].type === ":" && children[i + 1].type === NODE_TYPES.identifier) {
          const name1 = children[i + 1].text;
          scope.declareVar(name1);
          if (isGlobalContainer) globalScope.declareGlobal(name1);
          if (i + 4 < children.length && children[i + 2].type === "-" && children[i + 3].type === ":" && children[i + 4].type === NODE_TYPES.identifier) {
            const name2 = children[i + 4].text;
            const m1 = name1.match(/^([a-zA-Z_]+)(\d+)$/);
            const m2 = name2.match(/^([a-zA-Z_]+)(\d+)$/);
            if (m1 && m2 && m1[1].toLowerCase() === m2[1].toLowerCase()) {
              const start = Number.parseInt(m1[2], 10);
              const end = Number.parseInt(m2[2], 10);
              if (end >= start && end - start <= 1e3) {
                for (let k = start; k <= end; k++) {
                  const v = `${m1[1]}${k}`;
                  scope.declareVar(v);
                  if (isGlobalContainer) globalScope.declareGlobal(v);
                }
              }
            }
          }
        }
      }
      return;
    }
    if (node.type === NODE_TYPES.call_statement) {
      const nameNode = node.childForFieldName("name") ?? node.children.find((c) => c.type === NODE_TYPES.identifier);
      const routine = (nameNode?.text ?? "").toLowerCase();
      if (routine === "symput" || routine === "symputx") {
        const args = extractCallArgs(node);
        const firstArg = args[0];
        if (firstArg && firstArg.length === 1 && firstArg[0].type === NODE_TYPES.quoted_string) {
          const varName = stripQuotes(firstArg[0].text).trim();
          if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(varName)) {
            scope.declareVar(varName);
            const thirdArg = args[2];
            const explicitGlobal = thirdArg?.length === 1 && thirdArg[0].type === NODE_TYPES.quoted_string && /^g$/i.test(stripQuotes(thirdArg[0].text).trim());
            if (isGlobalContainer || explicitGlobal) {
              globalScope.declareGlobal(varName);
            }
          }
        }
      }
      return;
    }
    if (node.type === NODE_TYPES.function_call) {
      const nameNode = node.childForFieldName("name");
      const fn = (nameNode?.text ?? "").toLowerCase();
      if (fn === "dosubl" || fn === "execute") {
        const intoRe = /\binto\s*:([a-zA-Z_][a-zA-Z0-9_]*)/gi;
        const symputRe = /\bcall\s+symputx?\s*\(\s*['"]([a-zA-Z_][a-zA-Z0-9_]*)['"]/gi;
        for (const re of [intoRe, symputRe]) {
          let m;
          while ((m = re.exec(node.text)) !== null) {
            scope.declareVar(m[1]);
            if (isGlobalContainer) globalScope.declareGlobal(m[1]);
          }
        }
      }
    }
  });
}
function collectDirectNestedMacros(container) {
  const nested = [];
  function walk(node) {
    for (const child of node.children) {
      if (child.type === NODE_TYPES.macro_definition) {
        nested.push(child);
      } else {
        walk(child);
      }
    }
  }
  walk(container);
  return nested;
}
var undeclaredVariableRule = {
  id: "undeclared-variable",
  run: (tree, text, symbolIndex3) => {
    const diagnostics = [];
    const globalScope = new ScopeTracker();
    for (const autoVar of AUTO_MACRO_VARS) {
      globalScope.declareGlobal(autoVar.name);
    }
    if (symbolIndex3) {
      for (const name of symbolIndex3.getGlobalVariables()) {
        globalScope.declareGlobal(name);
      }
    }
    for (const gStmt of findNodesByType(tree, NODE_TYPES.macro_global_statement)) {
      for (const child of gStmt.children) {
        if (child.type === NODE_TYPES.identifier) globalScope.declareGlobal(child.text);
      }
    }
    for (const callStmt of findNodesByType(tree, NODE_TYPES.call_statement)) {
      const nameNode = callStmt.childForFieldName("name") ?? callStmt.children.find((c) => c.type === NODE_TYPES.identifier);
      if ((nameNode?.text ?? "").toLowerCase() === "symputx") {
        const args = extractCallArgs(callStmt);
        const firstArg = args[0];
        const thirdArg = args[2];
        if (firstArg?.length === 1 && firstArg[0].type === NODE_TYPES.quoted_string && thirdArg?.length === 1 && thirdArg[0].type === NODE_TYPES.quoted_string && /^g$/i.test(stripQuotes(thirdArg[0].text).trim())) {
          const varName = stripQuotes(firstArg[0].text).trim();
          if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(varName)) {
            globalScope.declareGlobal(varName);
          }
        }
      }
    }
    collectDeclarations(tree, globalScope, globalScope, true);
    walkExcludingNestedMacros(tree, (node) => {
      if (node.type !== NODE_TYPES.macro_variable_reference) return;
      if (isInsideNonResolvingQuote(node) || isIndirectOrSpacedMacroRef(node)) return;
      const nameNode = node.childForFieldName("name");
      if (nameNode && !globalScope.isDeclared(nameNode.text)) {
        diagnostics.push({
          severity: WARNING,
          range: nodeToRange(node, text),
          message: `Macro variable '&${nameNode.text}' may be undeclared`,
          source: "sas",
          code: DIAGNOSTIC_CODES.UNDECLARED_VARIABLE,
          data: { varName: nameNode.text, insideMacro: false }
        });
      }
    });
    function lintMacro(macro, parentScope) {
      const macroScope = new ScopeTracker();
      for (const v of parentScope.getDeclared()) macroScope.declareVar(v);
      const paramsNode = macro.childForFieldName("params");
      for (const p of extractParamNames(paramsNode)) {
        macroScope.declareParam(p);
      }
      collectDeclarations(macro, macroScope, globalScope, false);
      walkExcludingNestedMacros(macro, (node) => {
        if (node.type !== NODE_TYPES.macro_variable_reference) return;
        if (isInsideNonResolvingQuote(node) || isIndirectOrSpacedMacroRef(node)) return;
        const nameNode = node.childForFieldName("name");
        if (nameNode && !macroScope.isDeclared(nameNode.text)) {
          diagnostics.push({
            severity: WARNING,
            range: nodeToRange(node, text),
            message: `Macro variable '&${nameNode.text}' may be undeclared`,
            source: "sas",
            code: DIAGNOSTIC_CODES.UNDECLARED_VARIABLE,
            data: { varName: nameNode.text, insideMacro: true }
          });
        }
      });
      for (const childMacro of collectDirectNestedMacros(macro)) {
        lintMacro(childMacro, macroScope);
      }
    }
    for (const topMacro of collectDirectNestedMacros(tree)) {
      lintMacro(topMacro, globalScope);
    }
    return diagnostics;
  }
};
var missingMendLabelRule = {
  id: "missing-mend-label",
  run: (tree, text) => {
    const diagnostics = [];
    const macros = findNodesByType(tree, NODE_TYPES.macro_definition);
    for (const macro of macros) {
      const macroNameNode = macro.childForFieldName("name");
      if (!macroNameNode) continue;
      const macroName = macroNameNode.text;
      let mendNode = null;
      let mendSemiNode = null;
      let mendNameNode = null;
      for (let i = 0; i < macro.childCount; i++) {
        const child = macro.child(i);
        if (child?.type === "%mend") {
          mendNode = child;
          for (let j = i + 1; j < macro.childCount; j++) {
            const sibling = macro.child(j);
            if (sibling?.type === NODE_TYPES.identifier) mendNameNode = sibling;
            if (sibling?.type === ";") {
              mendSemiNode = sibling;
              break;
            }
          }
          break;
        }
      }
      if (!mendNode) continue;
      const mendRange = {
        start: nodeToRange(mendNode, text).start,
        end: nodeToRange(mendSemiNode ?? mendNameNode ?? mendNode, text).end
      };
      if (!mendNameNode) {
        diagnostics.push({
          severity: WARNING,
          range: mendRange,
          message: `%MEND should include label '%MEND ${macroName};' to match %MACRO name`,
          source: "sas",
          code: DIAGNOSTIC_CODES.MISSING_MEND_LABEL,
          data: { correctLabel: macroName }
        });
      } else if (mendNameNode.text.toLowerCase() !== macroName.toLowerCase()) {
        diagnostics.push({
          severity: WARNING,
          range: mendRange,
          message: `%MEND label '${mendNameNode.text}' does not match %MACRO name '${macroName}'`,
          source: "sas",
          code: DIAGNOSTIC_CODES.MISSING_MEND_LABEL,
          data: { correctLabel: macroName }
        });
      }
    }
    return diagnostics;
  }
};
var unusedParamRule = {
  id: "unused-param",
  run: (tree, text) => {
    const diagnostics = [];
    const macros = findNodesByType(tree, NODE_TYPES.macro_definition);
    for (const macro of macros) {
      const paramsNode = macro.childForFieldName("params");
      const paramNames = extractParamNames(paramsNode);
      if (paramNames.length === 0) continue;
      const bodyNodes = macro.children.filter((c) => c.type !== NODE_TYPES.macro_parameters);
      const referencedVars = findReferencedVars(bodyNodes);
      for (const param of paramNames) {
        if (!referencedVars.has(param.toLowerCase())) {
          let paramRange = nodeToRange(macro, text);
          if (paramsNode) {
            for (const child of paramsNode.children) {
              if (child.type === NODE_TYPES.macro_parameter) {
                const nameNode = child.childForFieldName("name");
                if (nameNode && nameNode.text.toLowerCase() === param.toLowerCase()) {
                  paramRange = nodeToRange(nameNode, text);
                  break;
                }
              }
            }
          }
          diagnostics.push({
            severity: WARNING,
            range: paramRange,
            message: `Macro parameter '${param}' is never used`,
            source: "sas",
            code: DIAGNOSTIC_CODES.UNUSED_PARAM
          });
        }
      }
    }
    return diagnostics;
  }
};
var unmatchedBlocksRule = {
  id: "unmatched-blocks",
  run: (tree, text) => {
    const diagnostics = [];
    const blockNodes = [
      ...findNodesByType(tree, NODE_TYPES.do_block),
      ...findNodesByType(tree, NODE_TYPES.macro_do_block),
      ...findNodesByType(tree, NODE_TYPES.select_statement),
      ...findNodesByType(tree, NODE_TYPES.gtl_define_block),
      ...findNodesByType(tree, NODE_TYPES.gtl_begingraph_block),
      ...findNodesByType(tree, NODE_TYPES.gtl_layout_block),
      ...findNodesByType(tree, NODE_TYPES.gtl_attrmap_block),
      ...findNodesByType(tree, NODE_TYPES.gtl_container_block),
      ...findNodesByType(tree, NODE_TYPES.ds2_block),
      ...findNodesByType(tree, NODE_TYPES.rsubmit_block),
      ...findNodesByType(tree, NODE_TYPES.submit_block),
      ...findNodesByType(tree, NODE_TYPES.iml_module_block)
    ];
    const matchedRanges = blockNodes.map((b) => ({
      startRow: b.startPosition.row,
      endRow: b.endPosition.row
    }));
    const bareStatements = findNodesByType(tree, NODE_TYPES.bare_statement);
    for (const stmt of bareStatements) {
      const firstChild = stmt.children[0];
      if (firstChild && firstChild.type === NODE_TYPES.identifier) {
        if (firstChild.text.toLowerCase() === "end") {
          const insideMatched = matchedRanges.some(
            (r) => stmt.startPosition.row >= r.startRow && stmt.endPosition.row <= r.endRow
          );
          let cur = stmt.parent;
          let insideOdsOrTemplateProc = false;
          while (cur) {
            if (cur.type === NODE_TYPES.proc_generic_step) {
              const pName = cur.childForFieldName("name")?.text ?? "";
              if (/^(odslist|odstable|odstext|template)$/i.test(pName)) {
                insideOdsOrTemplateProc = true;
              }
              break;
            }
            cur = cur.parent;
          }
          if (!insideMatched && !insideOdsOrTemplateProc) {
            diagnostics.push({
              severity: WARNING,
              range: nodeToRange(stmt, text),
              message: "END statement has no matching DO",
              source: "sas",
              code: DIAGNOSTIC_CODES.UNMATCHED_END
            });
          }
        }
      }
    }
    const errorNodes = findNodesByType(tree, "ERROR");
    for (const error of errorNodes) {
      let hasDo = false;
      let hasEnd = false;
      for (const child of error.children) {
        const childText = child.text.toLowerCase();
        if (childText === "do" || childText === "%do") hasDo = true;
        if (childText === "end" || childText === "%end") hasEnd = true;
      }
      if (hasDo && !hasEnd) {
        const doNode = error.children.find((c) => {
          const t = c.text.toLowerCase();
          return t === "do" || t === "%do";
        });
        if (doNode) {
          diagnostics.push({
            severity: WARNING,
            range: nodeToRange(doNode, text),
            message: "DO block has no matching END",
            source: "sas",
            code: DIAGNOSTIC_CODES.UNMATCHED_DO
          });
        }
      }
    }
    return diagnostics;
  }
};
var unbalancedProcRunRule = {
  id: "unbalanced-proc-run",
  run: (tree, text) => {
    const diagnostics = [];
    const procs = findNodesByType(tree, NODE_TYPES.proc_step);
    for (const proc of procs) {
      const innerStep = getInnerProcStep(proc);
      const hasDirectTerminator = innerStep.children.some(
        (c) => c.type === "run" || c.type === "quit"
      );
      const sibling = proc.nextNamedSibling;
      const hasSiblingTerminator = sibling?.type === "run_statement" || sibling?.type === "quit_statement";
      if (!hasDirectTerminator && !hasSiblingTerminator) {
        const nameNode = innerStep.childForFieldName("name");
        const procName = nameNode?.text ?? inferProcNameFromStep(innerStep);
        const procRange = nodeToRange(proc, text);
        const range = nameNode ? nodeToRange(nameNode, text) : procRange;
        const terminator = loadCatalogData().interactiveProcs.has(procName.toUpperCase()) ? "quit;" : "run;";
        diagnostics.push({
          severity: WARNING,
          range,
          message: "PROC step has no terminating RUN; or QUIT;",
          source: "sas",
          code: DIAGNOSTIC_CODES.UNBALANCED_PROC_RUN,
          data: {
            procName,
            insertAt: procRange.end,
            terminator
          }
        });
      }
    }
    return diagnostics;
  }
};
var FOOTGUNS = [
  {
    regex: /\boptions\b[^;]*\bobs\s*=\s*0\b/i,
    message: "options obs=0 silently drops all observations; likely unintended"
  }
];
var deprecatedSyntaxRule = {
  id: "deprecated-syntax",
  run: (tree, text) => {
    const diagnostics = [];
    const optionsStmts = findNodesByType(tree, NODE_TYPES.options_statement);
    for (const stmt of optionsStmts) {
      const stmtText = text.slice(stmt.startIndex, stmt.endIndex);
      for (const fg of FOOTGUNS) {
        if (fg.regex.test(stmtText)) {
          diagnostics.push({
            severity: WARNING,
            range: nodeToRange(stmt, text),
            message: fg.message,
            source: "sas",
            code: DIAGNOSTIC_CODES.DEPRECATED_SYNTAX
          });
        }
      }
    }
    return diagnostics;
  }
};
var RESERVED_NAMES = /* @__PURE__ */ new Set([
  "_ALL_",
  "_CHARACTER_",
  "_NUMERIC_",
  "_N_",
  "_ERROR_",
  "AND",
  "OR",
  "NOT",
  "EQ",
  "NE",
  "GT",
  "LT",
  "GE",
  "LE",
  "IN",
  "NOTIN"
]);
var SAS_NAME_MAX_LENGTH = 32;
var namingConventionRule = {
  id: "naming-convention",
  run: (tree, text) => {
    const diagnostics = [];
    const dataNames = findNodesByType(tree, NODE_TYPES.data_name);
    for (const dn of dataNames) {
      const dsNode = dn.childForFieldName("dataset");
      const name = dsNode?.text ?? dn.text;
      checkName(name, dn, "Dataset", diagnostics, text);
    }
    const assigns = findNodesByType(tree, NODE_TYPES.assignment_statement);
    for (const a of assigns) {
      const target = a.children[0];
      if (target?.type === NODE_TYPES.identifier) {
        checkName(target.text, target, "Variable", diagnostics, text);
      }
    }
    return diagnostics;
  }
};
function checkName(name, node, kind, diagnostics, text) {
  if (name.includes("&")) return;
  const upper = name.toUpperCase();
  if (RESERVED_NAMES.has(upper)) {
    diagnostics.push({
      severity: WARNING,
      range: nodeToRange(node, text),
      message: `${kind} name '${name}' is a reserved word and may cause ambiguity`,
      source: "sas",
      code: DIAGNOSTIC_CODES.NAMING_CONVENTION
    });
  } else if (name.length > SAS_NAME_MAX_LENGTH) {
    diagnostics.push({
      severity: WARNING,
      range: nodeToRange(node, text),
      message: `${kind} name '${name}' exceeds the ${SAS_NAME_MAX_LENGTH}-character SAS limit`,
      source: "sas",
      code: DIAGNOSTIC_CODES.NAMING_CONVENTION
    });
  }
}
var unreachableAfterRunRule = {
  id: "unreachable-after-run",
  run: (tree, text) => {
    const diagnostics = [];
    const children = tree.children;
    for (let i = 1; i < children.length; i++) {
      const prev = children[i - 1];
      const curr = children[i];
      const prevStepForTerminator = prev.type === NODE_TYPES.proc_step ? getInnerProcStep(prev) : prev;
      const prevIsTerminatedStep = (prev.type === NODE_TYPES.data_step || prev.type === NODE_TYPES.proc_step) && prevStepForTerminator.children.some((c) => c.type === "run" || c.type === "quit");
      if (prevIsTerminatedStep && curr.type === "ERROR") {
        const target = curr.children[0] ?? curr;
        diagnostics.push({
          severity: WARNING,
          range: nodeToRange(target, text),
          message: "Statement appears after a terminated step (run;/quit;) and is unreachable",
          source: "sas",
          code: DIAGNOSTIC_CODES.UNREACHABLE_AFTER_RUN
        });
      }
    }
    return diagnostics;
  }
};
var invalidProcOptionRule = {
  id: "invalid-proc-option",
  run: (tree, text) => {
    const diagnostics = [];
    const procs = findNodesByType(tree, NODE_TYPES.proc_step);
    for (const proc of procs) {
      const innerStep = getInnerProcStep(proc);
      const nameNode = innerStep.childForFieldName("name");
      const procName = nameNode?.text ?? inferProcNameFromStep(innerStep);
      const valid = getValidOptionsForProc(procName);
      if (valid.size === 0) continue;
      const optionsNode = innerStep.childForFieldName("options");
      if (!optionsNode) continue;
      const keyNodes = findProcOptionKeyNodes(optionsNode);
      for (const keyNode of keyNodes) {
        const key = keyNode.text.toLowerCase();
        if (valid.has(key) || UNION_OPTIONS.has(key)) continue;
        diagnostics.push({
          severity: WARNING,
          range: nodeToRange(keyNode, text),
          message: `Option '${keyNode.text}' is not valid for PROC ${procName.toUpperCase()}`,
          source: "sas",
          code: DIAGNOSTIC_CODES.INVALID_PROC_OPTION
        });
      }
    }
    return diagnostics;
  }
};
var RULES = [
  undeclaredVariableRule,
  missingMendLabelRule,
  unusedParamRule,
  unmatchedBlocksRule,
  unbalancedProcRunRule,
  deprecatedSyntaxRule,
  namingConventionRule,
  unreachableAfterRunRule,
  invalidProcOptionRule
];
function lintSemantic(rootNode, _text, symbolIndex3) {
  const text = _text ?? "";
  return RULES.flatMap((rule) => rule.run(rootNode, text, symbolIndex3));
}

// src/utils/debounce.ts
function createDebounceTimer(fn, delayMs) {
  let timer;
  return {
    trigger: ((...args) => {
      if (timer !== void 0) clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delayMs);
    }),
    cancel: () => {
      if (timer !== void 0) clearTimeout(timer);
    }
  };
}

// src/documents.ts
var parser = null;
var symbolIndex = null;
function setParser(p) {
  parser = p;
}
function reindexOrRemoveClosedFile(uri, index) {
  if (uri.startsWith("file:") && parser) {
    try {
      const fsPath = URI.parse(uri).fsPath;
      const diskText = fs2.readFileSync(fsPath, "utf8");
      const tree = parser.parse(diskText);
      if (tree) {
        index.updateFile(uri, tree.rootNode, diskText);
        return;
      }
    } catch {
    }
  }
  index.removeFile(uri);
}
function setupDocuments(connection2, index) {
  symbolIndex = index;
  const documents2 = new import_node.TextDocuments(TextDocument);
  const timers = /* @__PURE__ */ new Map();
  documents2.onDidChangeContent((change) => {
    const uri = change.document.uri;
    const version = change.document.version;
    const existing = timers.get(uri);
    if (existing) existing.cancel();
    const timer = createDebounceTimer(() => {
      const doc = documents2.get(uri);
      if (!doc || doc.version !== version) return;
      if (!parser) return;
      const sourceText = doc.getText();
      const tree = parser.parse(sourceText);
      const syntaxDiags = collectErrors(tree.rootNode, sourceText);
      const semanticDiags = lintSemantic(tree.rootNode, sourceText, symbolIndex ?? void 0);
      const diagnostics = [...syntaxDiags, ...semanticDiags];
      connection2.sendDiagnostics({
        uri,
        version,
        diagnostics
      });
      if (symbolIndex) {
        symbolIndex.updateFile(uri, tree.rootNode, sourceText);
      }
    }, 500);
    timers.set(uri, timer);
    timer.trigger();
  });
  documents2.onDidOpen((event) => {
    if (!parser) return;
    const text = event.document.getText();
    const tree = parser.parse(text);
    if (tree && symbolIndex) {
      symbolIndex.updateFile(event.document.uri, tree.rootNode, text);
    }
  });
  documents2.onDidClose((event) => {
    const timer = timers.get(event.document.uri);
    if (timer) {
      timer.cancel();
      timers.delete(event.document.uri);
    }
    connection2.sendDiagnostics({
      uri: event.document.uri,
      diagnostics: []
    });
    if (symbolIndex) {
      reindexOrRemoveClosedFile(event.document.uri, symbolIndex);
    }
  });
  return documents2;
}

// src/code-actions.ts
var import_node2 = __toESM(require_node3(), 1);
function handleCodeAction(params) {
  const actions = [];
  const uri = params.textDocument.uri;
  for (const diag of params.context.diagnostics) {
    if (diag.source !== "sas") continue;
    const code = diag.code;
    if (code === DIAGNOSTIC_CODES.MISSING_SEMICOLON) {
      actions.push({
        title: "Add missing semicolon",
        kind: import_node2.CodeActionKind.QuickFix,
        diagnostics: [diag],
        edit: {
          changes: {
            [uri]: [{
              range: { start: diag.range.end, end: diag.range.end },
              newText: ";"
            }]
          }
        }
      });
    }
    if (code === DIAGNOSTIC_CODES.MISSING_END) {
      actions.push({
        title: "Add missing END;",
        kind: import_node2.CodeActionKind.QuickFix,
        diagnostics: [diag],
        edit: {
          changes: {
            [uri]: [{
              range: { start: diag.range.end, end: diag.range.end },
              newText: "\nend;"
            }]
          }
        }
      });
    }
    if (code === DIAGNOSTIC_CODES.MISSING_RUN) {
      actions.push({
        title: "Add missing RUN;",
        kind: import_node2.CodeActionKind.QuickFix,
        diagnostics: [diag],
        edit: {
          changes: {
            [uri]: [{
              range: { start: diag.range.end, end: diag.range.end },
              newText: "\nrun;"
            }]
          }
        }
      });
    }
    if (code === DIAGNOSTIC_CODES.MISSING_QUIT) {
      actions.push({
        title: "Add missing QUIT;",
        kind: import_node2.CodeActionKind.QuickFix,
        diagnostics: [diag],
        edit: {
          changes: {
            [uri]: [{
              range: { start: diag.range.end, end: diag.range.end },
              newText: "\nquit;"
            }]
          }
        }
      });
    }
    if (code === DIAGNOSTIC_CODES.MISSING_MACRO_END) {
      const isMend = diag.message.includes("%MEND");
      actions.push({
        title: isMend ? "Add missing %MEND;" : "Add missing %END;",
        kind: import_node2.CodeActionKind.QuickFix,
        diagnostics: [diag],
        edit: {
          changes: {
            [uri]: [{
              range: { start: diag.range.end, end: diag.range.end },
              newText: isMend ? "\n%mend;" : "\n%end;"
            }]
          }
        }
      });
    }
    if (code === DIAGNOSTIC_CODES.UNBALANCED_PROC_RUN) {
      const data = diag.data;
      const insertAt = data?.insertAt ?? diag.range.end;
      const terminator = data?.terminator ?? "run;";
      const isQuit = terminator.toLowerCase().startsWith("quit");
      actions.push({
        title: isQuit ? "Add missing QUIT;" : "Add missing RUN;",
        kind: import_node2.CodeActionKind.QuickFix,
        diagnostics: [diag],
        edit: {
          changes: {
            [uri]: [{
              range: { start: insertAt, end: insertAt },
              newText: `
${terminator}`
            }]
          }
        }
      });
    }
    if (code === DIAGNOSTIC_CODES.UNDECLARED_VARIABLE) {
      const data = diag.data;
      if (data?.varName) {
        const lineStart = { line: diag.range.start.line, character: 0 };
        const insideMacro = Boolean(data.insideMacro);
        actions.push({
          title: insideMacro ? `Declare %LOCAL ${data.varName};` : `Declare %LET ${data.varName} = ;`,
          kind: import_node2.CodeActionKind.QuickFix,
          diagnostics: [diag],
          edit: {
            changes: {
              [uri]: [{
                range: { start: lineStart, end: lineStart },
                newText: insideMacro ? `%local ${data.varName};
` : `%let ${data.varName} = ;
`
              }]
            }
          }
        });
      }
    }
    if (code === DIAGNOSTIC_CODES.MISSING_MEND_LABEL) {
      const correctLabel = diag.data?.correctLabel;
      if (correctLabel) {
        actions.push({
          title: `Fix %MEND label to '%MEND ${correctLabel};'`,
          kind: import_node2.CodeActionKind.QuickFix,
          diagnostics: [diag],
          edit: {
            changes: {
              [uri]: [{
                range: diag.range,
                newText: `%mend ${correctLabel};`
              }]
            }
          }
        });
      }
    }
    if (code === DIAGNOSTIC_CODES.UNCLOSED_CONSTRUCT) {
      actions.push({
        title: "Close unclosed construct (add RUN;)",
        kind: import_node2.CodeActionKind.QuickFix,
        diagnostics: [diag],
        edit: {
          changes: {
            [uri]: [{
              range: { start: diag.range.end, end: diag.range.end },
              newText: "\nrun;"
            }]
          }
        }
      });
    }
  }
  return actions;
}

// src/symbol-index.ts
var SymbolIndex = class {
  symbols = /* @__PURE__ */ new Map();
  uriSymbols = /* @__PURE__ */ new Map();
  updateFile(uri, rootNode, sourceText) {
    this.removeFile(uri);
    const entries = extractSymbols(rootNode, uri, sourceText);
    this.uriSymbols.set(uri, entries);
    for (const entry of entries) {
      const key = entry.name.toLowerCase();
      const existing = this.symbols.get(key) || [];
      existing.push(entry);
      this.symbols.set(key, existing);
    }
  }
  removeFile(uri) {
    const entries = this.uriSymbols.get(uri);
    if (!entries) return;
    for (const entry of entries) {
      const key = entry.name.toLowerCase();
      const list = this.symbols.get(key);
      if (list) {
        const filtered = list.filter((e) => e !== entry);
        if (filtered.length === 0) {
          this.symbols.delete(key);
        } else {
          this.symbols.set(key, filtered);
        }
      }
    }
    this.uriSymbols.delete(uri);
  }
  lookup(name) {
    return this.symbols.get(name.toLowerCase()) || [];
  }
  getAllSymbols() {
    const out = [];
    for (const entries of this.uriSymbols.values()) {
      out.push(...entries);
    }
    return out;
  }
  getFileSymbols(uri) {
    return [...this.uriSymbols.get(uri) || []];
  }
  getSymbolsByKind(kind) {
    const out = [];
    for (const entries of this.uriSymbols.values()) {
      for (const entry of entries) {
        if (entry.kind === kind) out.push(entry);
      }
    }
    return out;
  }
  getGlobalVariables() {
    const seen = /* @__PURE__ */ new Set();
    const out = [];
    for (const entry of this.getSymbolsByKind(SYMBOL_KINDS.VARIABLE)) {
      if (entry.scope === "global") {
        const lower = entry.name.toLowerCase();
        if (!seen.has(lower)) {
          seen.add(lower);
          out.push(entry.name);
        }
      }
    }
    return out;
  }
  /**
   * Find all references to a symbol across all indexed files.
   * Per D-13: Includes the definition site in results, deduplicated.
   */
  findReferences(name, kind, getDocumentText, parseText) {
    const locations = [];
    const seen = /* @__PURE__ */ new Set();
    const lowerName = name.toLowerCase();
    const addLocation = (loc) => {
      const key = `${loc.uri}:${loc.range.start.line}:${loc.range.start.character}:${loc.range.end.line}:${loc.range.end.character}`;
      if (!seen.has(key)) {
        seen.add(key);
        locations.push(loc);
      }
    };
    const definitions = this.lookup(name).filter((e) => e.kind === kind);
    for (const def of definitions) {
      addLocation({ uri: def.uri, range: def.range });
    }
    for (const [uri] of this.uriSymbols) {
      const text = getDocumentText(uri);
      if (text === void 0) continue;
      if (kind === SYMBOL_KINDS.MACRO) {
        if (MACRO_KEYWORDS.has(lowerName)) continue;
        const root = parseText(text);
        if (root) {
          const callStmts = findNodesByType(root, NODE_TYPES.macro_call_statement);
          for (const stmt of callStmts) {
            const nameNode = stmt.childForFieldName("name");
            if (!nameNode) continue;
            const stripped = nameNode.text.trim().replace(/^%+/, "");
            if (stripped.toLowerCase() === lowerName) {
              const range = nodeToRange(nameNode, text);
              const trimmedLeading = nameNode.text.length - nameNode.text.trimStart().length;
              if (trimmedLeading > 0) {
                range.start.character += trimmedLeading;
              }
              addLocation({ uri, range });
            }
          }
        }
        for (const loc of findMacroCallSites(text, name, uri)) {
          addLocation(loc);
        }
      } else if (kind === SYMBOL_KINDS.DATASET || kind === SYMBOL_KINDS.LIBRARY) {
        const root = parseText(text);
        if (!root) continue;
        if (kind === SYMBOL_KINDS.LIBRARY) {
          for (const stmt of findNodesByType(root, NODE_TYPES.libname_statement)) {
            const nameNode = stmt.childForFieldName("name");
            if (nameNode && nameNode.text.toLowerCase() === lowerName) {
              addLocation({ uri, range: nodeToRange(nameNode, text) });
            }
          }
        }
        for (const dn of findNodesByType(root, NODE_TYPES.data_name)) {
          const libraryField = dn.childForFieldName("library");
          const datasetField = dn.childForFieldName("dataset");
          if (kind === SYMBOL_KINDS.DATASET && datasetField && datasetField.text.toLowerCase() === lowerName) {
            addLocation({ uri, range: nodeToRange(datasetField, text) });
          } else if (kind === SYMBOL_KINDS.LIBRARY && libraryField && libraryField.text.toLowerCase() === lowerName) {
            addLocation({ uri, range: nodeToRange(libraryField, text) });
          } else if (kind === SYMBOL_KINDS.DATASET && !datasetField && !libraryField) {
            const firstChild = dn.children[0];
            if (firstChild && firstChild.type === NODE_TYPES.identifier && firstChild.text.toLowerCase() === lowerName) {
              addLocation({ uri, range: nodeToRange(firstChild, text) });
            }
          }
        }
        for (const dr of findNodesByType(root, NODE_TYPES.data_reference)) {
          const ch = dr.children;
          if (ch.length >= 3 && ch[1].type === ".") {
            if (kind === SYMBOL_KINDS.LIBRARY && ch[0].text.toLowerCase() === lowerName) {
              addLocation({ uri, range: nodeToRange(ch[0], text) });
            } else if (kind === SYMBOL_KINDS.DATASET && ch[2].text.toLowerCase() === lowerName) {
              addLocation({ uri, range: nodeToRange(ch[2], text) });
            }
          } else if (kind === SYMBOL_KINDS.DATASET && ch[0]?.type === NODE_TYPES.identifier && ch[0].text.toLowerCase() === lowerName) {
            addLocation({ uri, range: nodeToRange(ch[0], text) });
          }
        }
        for (const po of findNodesByType(root, NODE_TYPES.proc_option)) {
          const key = po.children[0]?.text?.toLowerCase() ?? "";
          if (!DATA_REF_KEY_SET.has(key)) continue;
          const dotted = po.children.find((c) => c.type === "dotted_identifier");
          if (dotted) {
            const base = dotted.childForFieldName("base");
            const member = dotted.childForFieldName("member");
            if (kind === SYMBOL_KINDS.LIBRARY && base?.text.toLowerCase() === lowerName) {
              addLocation({ uri, range: nodeToRange(base, text) });
            } else if (kind === SYMBOL_KINDS.DATASET && member?.text.toLowerCase() === lowerName) {
              addLocation({ uri, range: nodeToRange(member, text) });
            }
          } else if (kind === SYMBOL_KINDS.DATASET) {
            const eqIdx = po.children.findIndex((c) => c.type === "=");
            const val = eqIdx >= 0 ? po.children[eqIdx + 1] : void 0;
            if (val?.type === NODE_TYPES.identifier && val.text.toLowerCase() === lowerName) {
              addLocation({ uri, range: nodeToRange(val, text) });
            }
          }
        }
        for (const sqlType of ["sql_table_ref", NODE_TYPES.sql_create_table, NODE_TYPES.sql_create_view]) {
          for (const node of findNodesByType(root, sqlType)) {
            for (let i = 0; i < node.children.length; i++) {
              const c = node.children[i];
              if (c.type !== NODE_TYPES.identifier || c.text.toLowerCase() !== lowerName) continue;
              const prev = node.children[i - 1];
              const next = node.children[i + 1];
              if (kind === SYMBOL_KINDS.LIBRARY && next?.type === ".") {
                addLocation({ uri, range: nodeToRange(c, text) });
              } else if (kind === SYMBOL_KINDS.DATASET && prev?.type === ".") {
                addLocation({ uri, range: nodeToRange(c, text) });
              }
            }
          }
        }
      } else if (kind === SYMBOL_KINDS.FCMP_FUNCTION) {
        const root = parseText(text);
        if (!root) continue;
        for (const fc of findNodesByType(root, NODE_TYPES.function_call)) {
          const nameNode = fc.childForFieldName("name");
          if (nameNode && nameNode.text.toLowerCase() === lowerName) {
            addLocation({ uri, range: nodeToRange(nameNode, text) });
          }
        }
        for (const cs of findNodesByType(root, NODE_TYPES.call_statement)) {
          const nameNode = cs.childForFieldName("name");
          if (nameNode && nameNode.text.toLowerCase() === lowerName) {
            addLocation({ uri, range: nodeToRange(nameNode, text) });
          }
        }
      } else {
        const root = parseText(text);
        if (!root) continue;
        const refs = findNodesByType(root, NODE_TYPES.macro_variable_reference);
        for (const ref of refs) {
          const nameNode = ref.childForFieldName("name");
          if (nameNode && nameNode.text.toLowerCase() === lowerName) {
            addLocation({ uri, range: nodeToRange(ref, text) });
          }
        }
        const re = new RegExp(`&+${escapeRegex(name)}\\b\\.?`, "gi");
        for (const dqs of findNodesByType(root, NODE_TYPES.double_quoted_string)) {
          if (isInsideNonResolvingMacroQuote(dqs)) continue;
          const strText = dqs.text;
          const baseRow = dqs.startPosition.row;
          const baseCol = dqs.startPosition.column;
          let m;
          re.lastIndex = 0;
          while ((m = re.exec(strText)) !== null) {
            const before = strText.slice(0, m.index);
            const parts = before.split("\n");
            const startLine = baseRow + parts.length - 1;
            const startCol = parts.length === 1 ? baseCol + parts[0].length : parts[parts.length - 1].length;
            const endCol = startCol + m[0].length;
            addLocation({
              uri,
              range: {
                start: { line: startLine, character: startCol },
                end: { line: startLine, character: endCol }
              }
            });
          }
        }
      }
    }
    return locations;
  }
  async scanWorkspace(_rootUri) {
  }
};
function isInsideMacro(node) {
  let parent = node.parent;
  while (parent) {
    if (parent.type === NODE_TYPES.macro_definition) return true;
    parent = parent.parent;
  }
  return false;
}
function stripQuotes2(raw) {
  const t = raw.trim();
  if (t.length >= 2 && (t.startsWith("'") && t.endsWith("'") || t.startsWith('"') && t.endsWith('"'))) {
    const q = t[0];
    return t.slice(1, -1).replace(new RegExp(q + q, "g"), q);
  }
  return t;
}
function extractCallArgs2(callNode) {
  const args = [];
  let inParens = false;
  let current = [];
  for (const child of callNode.children) {
    if (child.type === "(") {
      inParens = true;
      continue;
    }
    if (child.type === ")") {
      if (current.length > 0 || args.length > 0) args.push(current);
      break;
    }
    if (!inParens) continue;
    if (child.type === ",") {
      args.push(current);
      current = [];
    } else {
      current.push(child);
    }
  }
  return args;
}
function extractSymbols(rootNode, uri, sourceText) {
  const entries = [];
  const macros = findNodesByType(rootNode, NODE_TYPES.macro_definition);
  for (const macro of macros) {
    const nameNode = macro.childForFieldName("name");
    const paramsNode = macro.childForFieldName("params");
    const paramSignatures = [];
    if (paramsNode) {
      for (const child of paramsNode.children) {
        if (child.type === NODE_TYPES.macro_parameter) {
          const pn = child.childForFieldName("name");
          if (pn) {
            const defNode = child.childForFieldName("default");
            const defaultText = defNode?.text?.trim();
            paramSignatures.push(
              defaultText ? { name: pn.text, defaultValue: defaultText } : { name: pn.text }
            );
            entries.push({
              name: pn.text,
              kind: SYMBOL_KINDS.PARAMETER,
              uri,
              range: nodeToRange(pn, sourceText),
              scope: nameNode ? nameNode.text : "global"
            });
          }
        }
      }
    }
    if (nameNode) {
      entries.push({
        name: nameNode.text,
        kind: SYMBOL_KINDS.MACRO,
        uri,
        range: nodeToRange(nameNode, sourceText),
        scope: "global",
        ...paramSignatures.length > 0 ? { params: paramSignatures } : {}
      });
    }
  }
  const letStmts = findNodesByType(rootNode, NODE_TYPES.macro_let_statement);
  for (const stmt of letStmts) {
    if (!isInsideMacro(stmt)) {
      const nameNode = stmt.childForFieldName("name");
      if (nameNode) {
        entries.push({
          name: nameNode.text,
          kind: SYMBOL_KINDS.VARIABLE,
          uri,
          range: nodeToRange(nameNode, sourceText),
          scope: "global"
        });
      }
    }
  }
  const globalStmts = findNodesByType(rootNode, NODE_TYPES.macro_global_statement);
  for (const stmt of globalStmts) {
    for (const child of stmt.children) {
      if (child.type === NODE_TYPES.identifier) {
        entries.push({
          name: child.text,
          kind: SYMBOL_KINDS.VARIABLE,
          uri,
          range: nodeToRange(child, sourceText),
          scope: "global"
        });
      }
    }
  }
  const intoClauses = findNodesByType(rootNode, NODE_TYPES.sql_into_clause);
  for (const clause of intoClauses) {
    if (isInsideMacro(clause)) continue;
    for (let i = 0; i < clause.children.length - 1; i++) {
      if (clause.children[i].type === ":" && clause.children[i + 1].type === NODE_TYPES.identifier) {
        const idNode = clause.children[i + 1];
        entries.push({
          name: idNode.text,
          kind: SYMBOL_KINDS.VARIABLE,
          uri,
          range: nodeToRange(idNode, sourceText),
          scope: "global"
        });
      }
    }
  }
  const callStmts = findNodesByType(rootNode, NODE_TYPES.call_statement);
  for (const callStmt of callStmts) {
    const nameNode = callStmt.childForFieldName("name") ?? callStmt.children.find((c) => c.type === NODE_TYPES.identifier);
    const routine = (nameNode?.text ?? "").toLowerCase();
    if (routine !== "symput" && routine !== "symputx") continue;
    const args = extractCallArgs2(callStmt);
    const firstArg = args[0];
    if (!firstArg || firstArg.length !== 1 || firstArg[0].type !== NODE_TYPES.quoted_string) continue;
    const varName = stripQuotes2(firstArg[0].text).trim();
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(varName)) continue;
    const thirdArg = args[2];
    const explicitGlobal = thirdArg?.length === 1 && thirdArg[0].type === NODE_TYPES.quoted_string && /^g$/i.test(stripQuotes2(thirdArg[0].text).trim());
    if (!isInsideMacro(callStmt) || explicitGlobal) {
      entries.push({
        name: varName,
        kind: SYMBOL_KINDS.VARIABLE,
        uri,
        range: nodeToRange(firstArg[0], sourceText),
        scope: "global"
      });
    }
  }
  const dataSteps = findNodesByType(rootNode, NODE_TYPES.data_step);
  for (const ds of dataSteps) {
    for (const dataNameNode of ds.childrenForFieldName("name")) {
      const libraryField = dataNameNode.childForFieldName("library");
      const datasetField = dataNameNode.childForFieldName("dataset");
      if (libraryField && datasetField) {
        entries.push({
          name: datasetField.text,
          kind: SYMBOL_KINDS.DATASET,
          uri,
          range: nodeToRange(datasetField, sourceText),
          scope: libraryField.text.toLowerCase()
        });
      } else {
        const firstChild = dataNameNode.children[0];
        if (firstChild && firstChild.type === NODE_TYPES.identifier) {
          const nameText = firstChild.text;
          if (nameText.toUpperCase() !== "_NULL_") {
            entries.push({
              name: nameText,
              kind: SYMBOL_KINDS.DATASET,
              uri,
              range: nodeToRange(firstChild, sourceText),
              scope: "work"
            });
          }
        }
      }
    }
  }
  for (const sqlType of [NODE_TYPES.sql_create_table, NODE_TYPES.sql_create_view]) {
    for (const stmt of findNodesByType(rootNode, sqlType)) {
      const ch = stmt.children;
      if (ch.length >= 3 && ch[2]?.type === NODE_TYPES.identifier) {
        if (ch[3]?.type === "." && ch[4]?.type === NODE_TYPES.identifier) {
          entries.push({
            name: ch[4].text,
            kind: SYMBOL_KINDS.DATASET,
            uri,
            range: nodeToRange(ch[4], sourceText),
            scope: ch[2].text.toLowerCase()
          });
        } else {
          entries.push({
            name: ch[2].text,
            kind: SYMBOL_KINDS.DATASET,
            uri,
            range: nodeToRange(ch[2], sourceText),
            scope: "work"
          });
        }
      }
    }
  }
  for (const outStmt of findNodesByType(rootNode, NODE_TYPES.proc_output_statement)) {
    const ref = outStmt.children.find((c) => c.type === NODE_TYPES.data_reference);
    if (ref) {
      const ch = ref.children;
      if (ch.length >= 3 && ch[1].type === ".") {
        entries.push({
          name: ch[2].text,
          kind: SYMBOL_KINDS.DATASET,
          uri,
          range: nodeToRange(ch[2], sourceText),
          scope: ch[0].text.toLowerCase()
        });
      } else if (ch[0]?.type === NODE_TYPES.identifier) {
        entries.push({
          name: ch[0].text,
          kind: SYMBOL_KINDS.DATASET,
          uri,
          range: nodeToRange(ch[0], sourceText),
          scope: "work"
        });
      }
    }
  }
  for (const po of findNodesByType(rootNode, NODE_TYPES.proc_option)) {
    const key = po.children[0]?.text?.toLowerCase() ?? "";
    if (key !== "out" && key !== "out2" && key !== "dupout") continue;
    const dotted = po.children.find((c) => c.type === "dotted_identifier");
    if (dotted) {
      const base = dotted.childForFieldName("base");
      const member = dotted.childForFieldName("member");
      if (base && member) {
        entries.push({
          name: member.text,
          kind: SYMBOL_KINDS.DATASET,
          uri,
          range: nodeToRange(member, sourceText),
          scope: base.text.toLowerCase()
        });
      }
    } else {
      const eqIdx = po.children.findIndex((c) => c.type === "=");
      const val = eqIdx >= 0 ? po.children[eqIdx + 1] : void 0;
      if (val?.type === NODE_TYPES.identifier) {
        entries.push({
          name: val.text,
          kind: SYMBOL_KINDS.DATASET,
          uri,
          range: nodeToRange(val, sourceText),
          scope: "work"
        });
      }
    }
  }
  const libnameStmts = findNodesByType(rootNode, NODE_TYPES.libname_statement);
  for (const stmt of libnameStmts) {
    const nameNode = stmt.childForFieldName("name");
    if (nameNode) {
      entries.push({
        name: nameNode.text,
        kind: SYMBOL_KINDS.LIBRARY,
        uri,
        range: nodeToRange(nameNode, sourceText),
        scope: "global"
      });
    }
  }
  for (const blockType of [NODE_TYPES.fcmp_function_block, NODE_TYPES.fcmp_subroutine_block]) {
    const blocks = findNodesByType(rootNode, blockType);
    const kindLabel = blockType === NODE_TYPES.fcmp_subroutine_block ? "subroutine" : "function";
    for (const block of blocks) {
      const nameNode = block.childForFieldName("name");
      if (!nameNode) continue;
      const params = [];
      let inParens = false;
      for (const child of block.children) {
        if (child.type === "(") {
          inParens = true;
          continue;
        }
        if (child.type === ")") break;
        if (inParens && child.type === NODE_TYPES.identifier) {
          params.push({ name: child.text });
        }
      }
      entries.push({
        name: nameNode.text,
        kind: SYMBOL_KINDS.FCMP_FUNCTION,
        uri,
        range: nodeToRange(nameNode, sourceText),
        scope: kindLabel,
        ...params.length > 0 ? { params } : {}
      });
    }
  }
  for (const gtl of findNodesByType(rootNode, NODE_TYPES.gtl_define_block)) {
    const nameNode = gtl.childForFieldName("name");
    if (nameNode) {
      const member = nameNode.type === "dotted_identifier" ? nameNode.childForFieldName("member") : nameNode;
      if (member) {
        entries.push({
          name: member.text,
          kind: SYMBOL_KINDS.TEMPLATE,
          uri,
          range: nodeToRange(member, sourceText),
          scope: "statgraph"
        });
      }
    }
  }
  for (const tmpl of findNodesByType(rootNode, NODE_TYPES.template_define_block)) {
    const kindNode = tmpl.childForFieldName("kind");
    const nameNode = tmpl.childForFieldName("name");
    if (kindNode && nameNode) {
      const member = nameNode.type === "dotted_identifier" ? nameNode.childForFieldName("member") : nameNode;
      if (member) {
        entries.push({
          name: member.text,
          kind: SYMBOL_KINDS.TEMPLATE,
          uri,
          range: nodeToRange(member, sourceText),
          scope: kindNode.text.toLowerCase()
        });
      }
    }
  }
  for (const odsStmt of findNodesByType(rootNode, NODE_TYPES.ods_statement)) {
    const dest = odsStmt.childForFieldName("destination")?.text?.toUpperCase() ?? "";
    if (dest !== "OUTPUT") continue;
    for (const opt of odsStmt.children) {
      if (opt.type !== NODE_TYPES.ods_option) continue;
      const eqIdx = opt.children.findIndex((c) => c.type === "=");
      const val = eqIdx >= 0 ? opt.children[eqIdx + 1] : void 0;
      if (!val) continue;
      if (val.type === "dotted_identifier") {
        const base = val.childForFieldName("base");
        const member = val.childForFieldName("member");
        if (base && member) {
          entries.push({
            name: member.text,
            kind: SYMBOL_KINDS.DATASET,
            uri,
            range: nodeToRange(member, sourceText),
            scope: base.text.toLowerCase()
          });
        }
      } else if (val.type === NODE_TYPES.identifier) {
        entries.push({
          name: val.text,
          kind: SYMBOL_KINDS.DATASET,
          uri,
          range: nodeToRange(val, sourceText),
          scope: "work"
        });
      }
    }
  }
  for (const stmt of findNodesByType(rootNode, NODE_TYPES.filename_statement)) {
    const nameNode = stmt.childForFieldName("name");
    if (nameNode) {
      entries.push({
        name: nameNode.text,
        kind: SYMBOL_KINDS.FILENAME,
        uri,
        range: nodeToRange(nameNode, sourceText),
        scope: "global"
      });
    }
  }
  for (const stmt of findNodesByType(rootNode, "format_value_statement")) {
    const kwText = stmt.children[0]?.text?.toLowerCase() ?? "value";
    let isChar = false;
    for (let i = 1; i < stmt.children.length; i++) {
      const ch = stmt.children[i];
      if (ch.type === "$") {
        isChar = true;
        continue;
      }
      if (ch.type === NODE_TYPES.identifier) {
        entries.push({
          name: isChar ? `$${ch.text}` : ch.text,
          kind: SYMBOL_KINDS.FORMAT,
          uri,
          range: nodeToRange(ch, sourceText),
          scope: kwText
        });
        break;
      }
    }
  }
  for (const mod of findNodesByType(rootNode, NODE_TYPES.iml_module_block)) {
    const nameNode = mod.children.find((c) => c.type === NODE_TYPES.identifier);
    if (nameNode) {
      entries.push({
        name: nameNode.text,
        kind: SYMBOL_KINDS.IML_MODULE,
        uri,
        range: nodeToRange(nameNode, sourceText),
        scope: "iml"
      });
    }
  }
  return entries;
}
function isInsideNonResolvingMacroQuote(node) {
  let cur = node.parent;
  while (cur) {
    if (cur.type === NODE_TYPES.macro_quoting_function) {
      const nameNode = cur.childForFieldName("name") ?? cur.children[0];
      const fn = (nameNode?.text ?? "").trim().toLowerCase().replace(/^%+/, "");
      if (fn === "nrstr" || fn === "nrquote" || fn === "nrbquote") return true;
    }
    cur = cur.parent;
  }
  return false;
}
var DATA_REF_KEY_SET = /* @__PURE__ */ new Set([
  "data",
  "out",
  "out2",
  "dupout",
  "map",
  "anno",
  "annotate",
  "classdata",
  "base",
  "compare"
]);
var MACRO_KEYWORDS = /* @__PURE__ */ new Set([
  "macro",
  "mend",
  "let",
  "do",
  "end",
  "if",
  "then",
  "else",
  "global",
  "local",
  "put",
  "sysevalf",
  "sysfunc",
  "qsysfunc",
  "eval",
  "scan",
  "qscan",
  "substr",
  "qsubstr",
  "upcase",
  "qupcase",
  "lowcase",
  "qlowcase",
  "length",
  "index",
  "symget",
  "symexist",
  "sysmacexist",
  "superq",
  "datatyp",
  "goto",
  "return",
  "abort",
  "symdel",
  "include",
  "inc",
  "quote",
  "nrquote",
  "str",
  "nrstr",
  "bquote",
  "nrbquote",
  "unquote",
  "cmpres",
  "qcmpres",
  "left",
  "qleft",
  "trim",
  "qtrim",
  "verify"
]);
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function findMacroCallSites(text, macroName, uri) {
  if (MACRO_KEYWORDS.has(macroName.toLowerCase())) return [];
  const results = [];
  const pattern = new RegExp(`%${escapeRegex(macroName)}\\b`, "gi");
  let match;
  while ((match = pattern.exec(text)) !== null) {
    const before = text.substring(0, match.index);
    const lines = before.split("\n");
    const line = lines.length - 1;
    const rawColText = lines[lines.length - 1].replace(/\r$/, "");
    const character = rawColText.length;
    results.push({
      uri,
      range: {
        start: { line, character },
        end: { line, character: character + match[0].length }
      }
    });
  }
  return results;
}

// src/navigation.ts
var import_node3 = __toESM(require_node3(), 1);
import fs3 from "node:fs";

// src/analysis/cursor-symbol.ts
function isOptionKeyContext(node) {
  let cur = node;
  while (cur) {
    if (cur.type === NODE_TYPES.proc_option_key || cur.type === NODE_TYPES.data_set_option_key) {
      return true;
    }
    if (cur.type === NODE_TYPES.proc_option || cur.type === NODE_TYPES.data_set_option || cur.type === NODE_TYPES.proc_options || cur.type === NODE_TYPES.statement) {
      break;
    }
    cur = cur.parent;
  }
  return false;
}
var DATA_REF_OPTION_KEYS = /* @__PURE__ */ new Set([
  "data",
  "out",
  "out2",
  "dupout",
  "map",
  "anno",
  "annotate",
  "classdata",
  "base",
  "compare"
]);
function isDottedDataSetRefContext(dotted) {
  const parent = dotted.parent;
  if (!parent) return false;
  if (parent.type === NODE_TYPES.proc_option) {
    const key = parent.children[0]?.text?.toLowerCase() ?? "";
    return DATA_REF_OPTION_KEYS.has(key);
  }
  if (parent.type === NODE_TYPES.ods_option) {
    const key = parent.children[0]?.text?.toLowerCase() ?? "";
    return key === "out" || key === "data";
  }
  return false;
}
function isSqlTableRefNode(node) {
  if (!node) return false;
  return node.type === "sql_table_ref" || node.type === NODE_TYPES.sql_create_table || node.type === NODE_TYPES.sql_create_view || node.type === "sql_drop_statement" || node.type === "sql_insert_into" || node.type === "sql_delete_statement" || node.type === "sql_update_statement" || node.type === "sql_alter_table" || node.type === "sql_describe_statement";
}
function isInDataSetRef(node) {
  let cur = node;
  while (cur) {
    if (cur.type === NODE_TYPES.data_name || cur.type === NODE_TYPES.data_reference) {
      return true;
    }
    if (cur.type === NODE_TYPES.data_step || cur.type === NODE_TYPES.proc_step || cur.type === NODE_TYPES.macro_definition) {
      break;
    }
    cur = cur.parent;
  }
  return false;
}
function isInsideDataOrFcmpStep(node) {
  let cur = node;
  while (cur) {
    if (cur.type === NODE_TYPES.data_step || cur.type === NODE_TYPES.fcmp_function_block || cur.type === NODE_TYPES.fcmp_subroutine_block) {
      return true;
    }
    if (cur.type === NODE_TYPES.proc_step || cur.type === NODE_TYPES.macro_definition) {
      return false;
    }
    cur = cur.parent;
  }
  return false;
}
function isMacroDoLoopVar(node) {
  const parent = node.parent;
  if (!parent || parent.type !== NODE_TYPES.macro_do_block) return false;
  const children = parent.children;
  return children.length >= 3 && children[0].text.toLowerCase() === "%do" && children[1].startIndex === node.startIndex && children[2].type === "=";
}
function isSqlIntoVar(node) {
  const parent = node.parent;
  if (!parent || parent.type !== NODE_TYPES.sql_into_clause) return false;
  const prev = node.previousSibling;
  return prev !== null && prev.type === ":";
}
function nearestStatementAncestor(node) {
  let cur = node;
  while (cur) {
    if (cur.isNamed && cur.type.endsWith("_statement")) return cur;
    cur = cur.parent;
  }
  return null;
}
function enclosingProcName(node) {
  let cur = node;
  while (cur) {
    if (cur.type === NODE_TYPES.gtl_define_block) {
      return "STATGRAPH";
    }
    if (cur.type === NODE_TYPES.template_define_block) {
      const kind = cur.childForFieldName("kind")?.text?.toUpperCase();
      if (kind === "TAGSET") return "DEFINE_TAGSET";
      if (kind === "EVENT") return "DEFINE_EVENT";
    }
    if (cur.type === NODE_TYPES.proc_generic_step) {
      const nameNode = cur.childForFieldName("name");
      if (nameNode) return nameNode.text;
    }
    cur = cur.parent;
  }
  return void 0;
}
function cleanNodeRange(node, docText) {
  const range = nodeToRange(node, docText);
  const leadingWs = node.text.length - node.text.trimStart().length;
  if (leadingWs > 0) {
    range.start.character += leadingWs;
  }
  return range;
}
function detectMacroRefInToken(tokenNode, tsRow, tsCol, docText, symbolIndex3) {
  const startRow = tokenNode.startPosition.row;
  const startCol = tokenNode.startPosition.column;
  const rawLines = tokenNode.text.split("\n");
  const lineOffset = tsRow - startRow;
  if (lineOffset < 0 || lineOffset >= rawLines.length) return null;
  const lineSlice = rawLines[lineOffset];
  const lineStartCol = lineOffset === 0 ? startCol : 0;
  const colInSlice = tsCol - lineStartCol;
  if (colInSlice < 0 || colInSlice > lineSlice.length) return null;
  const re = /&+([a-zA-Z_][a-zA-Z0-9_]*)\.?/g;
  let match;
  while ((match = re.exec(lineSlice)) !== null) {
    const mStart = match.index;
    const mEnd = match.index + match[0].length;
    if (colInSlice >= mStart && colInSlice < mEnd) {
      const name = match[1];
      const varEntry = symbolIndex3.lookup(name).find((e) => e.kind === SYMBOL_KINDS.VARIABLE || e.kind === SYMBOL_KINDS.PARAMETER);
      return {
        name,
        kind: varEntry?.kind ?? SYMBOL_KINDS.VARIABLE,
        range: {
          start: tsPointToLsp({ row: tsRow, column: lineStartCol + mStart }, docText),
          end: tsPointToLsp({ row: tsRow, column: lineStartCol + mEnd }, docText)
        },
        isExplicitMacroRef: true
      };
    }
  }
  return null;
}
function identifyCursorSymbol(position, document, rootNode, symbolIndex3) {
  const docText = document.getText();
  const { row, column: col } = lspPosToTsPoint(position, docText);
  const rawNode = findNodeAtPosition(rootNode, row, col);
  if (rawNode) {
    if (rawNode.type === NODE_TYPES.format_specifier) {
      return {
        name: rawNode.text.trim(),
        kind: SYMBOL_KINDS.FORMAT,
        range: cleanNodeRange(rawNode, docText)
      };
    }
    if (rawNode.type === NODE_TYPES.double_quoted_string || rawNode.type === NODE_TYPES.macro_text_token || rawNode.type === NODE_TYPES.macro_quoted_text_token) {
      const inlineVar = detectMacroRefInToken(rawNode, row, col, docText, symbolIndex3);
      if (inlineVar) return inlineVar;
    }
    if (rawNode.type === NODE_TYPES.macro_call_name) {
      const raw = rawNode.text.trim();
      const name = raw.startsWith("%") ? raw.slice(1) : raw;
      if (name) {
        const hasMacroDef = symbolIndex3.lookup(name).some((e) => e.kind === SYMBOL_KINDS.MACRO);
        return {
          name,
          kind: hasMacroDef ? SYMBOL_KINDS.MACRO : SYMBOL_KINDS.MACRO_FUNCTION,
          range: cleanNodeRange(rawNode, docText)
        };
      }
    }
    if (rawNode.type === NODE_TYPES.macro_function_name) {
      const raw = rawNode.text.trim();
      const name = raw.startsWith("%") ? raw.slice(1) : raw;
      if (name) {
        return {
          name,
          kind: SYMBOL_KINDS.MACRO_FUNCTION,
          range: cleanNodeRange(rawNode, docText)
        };
      }
    }
    if (rawNode.type === NODE_TYPES.proc_statement_keyword) {
      return {
        name: rawNode.text.trim(),
        kind: SYMBOL_KINDS.STATEMENT,
        range: cleanNodeRange(rawNode, docText),
        contextProc: enclosingProcName(rawNode)
      };
    }
    if (!rawNode.isNamed) {
      const text = rawNode.text;
      if (text && /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(text)) {
        const upper = normalizeNumberedStatement(text);
        const procCtx = enclosingProcName(rawNode);
        if (isOptionKeyContext(rawNode)) {
          return {
            name: text,
            kind: SYMBOL_KINDS.OPTION,
            range: nodeToRange(rawNode, docText),
            contextProc: procCtx
          };
        }
        const stmtAncestor = nearestStatementAncestor(rawNode);
        const insideFunctionArgs = rawNode.parent?.type === NODE_TYPES.function_call;
        const catalogData = loadCatalogData();
        if (stmtAncestor && !insideFunctionArgs && (stmtAncestor.startIndex === rawNode.startIndex || Boolean(procCtx)) && (procCtx || loadCatalogDataStmt(upper) || catalogData.globalStatements.has(upper) || catalogData.statementOptions.has(upper))) {
          return {
            name: text,
            kind: SYMBOL_KINDS.STATEMENT,
            range: nodeToRange(rawNode, docText),
            contextProc: procCtx
          };
        }
        if (PROC_CATALOG[upper] && rawNode.parent?.type === NODE_TYPES.proc_name) {
          return {
            name: text,
            kind: SYMBOL_KINDS.PROC,
            range: nodeToRange(rawNode, docText)
          };
        }
        if (isKeyword(text)) {
          return {
            name: text,
            kind: SYMBOL_KINDS.KEYWORD,
            range: nodeToRange(rawNode, docText),
            contextProc: procCtx
          };
        }
        const stmt2 = loadCatalogDataStmt(upper);
        if (stmt2) {
          return {
            name: text,
            kind: SYMBOL_KINDS.STATEMENT,
            range: nodeToRange(rawNode, docText),
            contextProc: procCtx
          };
        }
      }
    }
    const node = rawNode.isNamed ? rawNode : rawNode.parent;
    if (!node) return null;
    if (node.type === NODE_TYPES.graph_option_key || node.parent?.type === NODE_TYPES.graph_option_key) {
      const keyNode = node.type === NODE_TYPES.graph_option_key ? node : node.parent;
      const stmtAnc = nearestStatementAncestor(keyNode);
      const rawStmt = stmtAnc?.children[0]?.text ?? "";
      return {
        name: keyNode.text,
        kind: SYMBOL_KINDS.OPTION,
        range: cleanNodeRange(keyNode, docText),
        contextProc: enclosingProcName(keyNode),
        contextStmt: rawStmt ? normalizeNumberedStatement(rawStmt) : void 0
      };
    }
    if (node.type === NODE_TYPES.ods_destination || node.parent?.type === NODE_TYPES.ods_destination) {
      const destNode = node.type === NODE_TYPES.ods_destination ? node : node.parent;
      return {
        name: destNode.text,
        kind: SYMBOL_KINDS.STATEMENT,
        range: cleanNodeRange(destNode, docText),
        contextStmt: "ODS"
      };
    }
    if (node.type === NODE_TYPES.ods_option_key || node.parent?.type === NODE_TYPES.ods_option_key) {
      const keyNode = node.type === NODE_TYPES.ods_option_key ? node : node.parent;
      let odsStmt = keyNode;
      while (odsStmt && odsStmt.type !== NODE_TYPES.ods_statement) {
        odsStmt = odsStmt.parent;
      }
      const dest = odsStmt?.childForFieldName("destination")?.text ?? "";
      return {
        name: keyNode.text,
        kind: SYMBOL_KINDS.OPTION,
        range: cleanNodeRange(keyNode, docText),
        contextStmt: dest ? `ODS ${dest.toUpperCase()}` : "ODS"
      };
    }
    const macroVarNode = node.type === NODE_TYPES.macro_variable_reference ? node : node.parent?.type === NODE_TYPES.macro_variable_reference ? node.parent : null;
    if (macroVarNode) {
      const nameNode = macroVarNode.childForFieldName("name");
      if (nameNode) {
        const name = nameNode.text;
        const entries = symbolIndex3.lookup(name);
        const varEntry = entries.find(
          (e) => e.kind === SYMBOL_KINDS.VARIABLE || e.kind === SYMBOL_KINDS.PARAMETER
        );
        return {
          name,
          kind: varEntry?.kind ?? SYMBOL_KINDS.VARIABLE,
          range: cleanNodeRange(macroVarNode, docText),
          isExplicitMacroRef: true
        };
      }
    }
    if (node.type === NODE_TYPES.identifier) {
      const parent = node.parent;
      const procCtx = enclosingProcName(node);
      if (parent?.type === NODE_TYPES.macro_definition) {
        const macroNameNode = parent.childForFieldName("name");
        const prev = node.previousSibling;
        if (macroNameNode?.startIndex === node.startIndex || prev?.type === "%macro" || prev?.type === "%mend") {
          return { name: node.text, kind: SYMBOL_KINDS.MACRO, range: nodeToRange(node, docText) };
        }
        if (!prev || prev.type !== "=") {
          return {
            name: node.text,
            kind: SYMBOL_KINDS.OPTION,
            range: nodeToRange(node, docText),
            contextStmt: "%MACRO"
          };
        }
      }
      if (parent?.type === NODE_TYPES.macro_parameter) {
        return { name: node.text, kind: SYMBOL_KINDS.PARAMETER, range: nodeToRange(node, docText) };
      }
      if (parent?.type === NODE_TYPES.macro_let_statement && parent.childForFieldName("name")?.startIndex === node.startIndex) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.VARIABLE,
          range: nodeToRange(node, docText),
          isExplicitMacroRef: true
        };
      }
      if (parent?.type === NODE_TYPES.macro_local_statement || parent?.type === NODE_TYPES.macro_global_statement) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.VARIABLE,
          range: nodeToRange(node, docText),
          isExplicitMacroRef: true
        };
      }
      if (isMacroDoLoopVar(node) || isSqlIntoVar(node)) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.VARIABLE,
          range: nodeToRange(node, docText),
          isExplicitMacroRef: true
        };
      }
      if ((parent?.type === NODE_TYPES.fcmp_function_block || parent?.type === NODE_TYPES.fcmp_subroutine_block) && parent.childForFieldName("name")?.startIndex === node.startIndex) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.FCMP_FUNCTION,
          range: nodeToRange(node, docText)
        };
      }
      if (parent?.type === NODE_TYPES.call_statement && parent.childForFieldName("name")?.startIndex === node.startIndex) {
        return { name: node.text, kind: SYMBOL_KINDS.FUNCTION, range: nodeToRange(node, docText) };
      }
      if (parent?.type === NODE_TYPES.proc_name || parent?.type === NODE_TYPES.proc_generic_step && parent.childForFieldName("name")?.startIndex === node.startIndex) {
        return { name: node.text, kind: SYMBOL_KINDS.PROC, range: nodeToRange(node, docText) };
      }
      if (parent?.type === NODE_TYPES.function_call && parent.childForFieldName("name")?.startIndex === node.startIndex) {
        return { name: node.text, kind: SYMBOL_KINDS.FUNCTION, range: nodeToRange(node, docText) };
      }
      if (parent?.type === NODE_TYPES.iml_expression && node.nextSibling?.type === "(") {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.FUNCTION,
          range: nodeToRange(node, docText),
          contextProc: procCtx ?? "IML"
        };
      }
      if (parent?.type === "method_call" && parent.childForFieldName("method")?.startIndex === node.startIndex) {
        return { name: node.text, kind: SYMBOL_KINDS.FUNCTION, range: nodeToRange(node, docText) };
      }
      if (isOptionKeyContext(node)) {
        const stmtAnc = nearestStatementAncestor(node);
        let contextStmt;
        if (stmtAnc) {
          const kwNode = stmtAnc.childForFieldName("keyword") ?? stmtAnc.children[0];
          if (kwNode) contextStmt = kwNode.text;
        }
        return {
          name: node.text,
          kind: SYMBOL_KINDS.OPTION,
          range: nodeToRange(node, docText),
          contextProc: procCtx,
          contextStmt
        };
      }
      if (parent?.type === NODE_TYPES.style_override_block && node.nextSibling?.type === "=") {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.OPTION,
          range: nodeToRange(node, docText),
          contextProc: procCtx,
          contextStmt: "STYLE"
        };
      }
      if (parent?.type === NODE_TYPES.libname_statement && parent.childForFieldName("name")?.startIndex === node.startIndex) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.LIBRARY,
          range: nodeToRange(node, docText)
        };
      }
      if (parent?.type === NODE_TYPES.data_name) {
        const libField = parent.childForFieldName("library");
        if (libField?.startIndex === node.startIndex) {
          return {
            name: node.text,
            kind: SYMBOL_KINDS.LIBRARY,
            range: nodeToRange(node, docText)
          };
        }
        return {
          name: node.text,
          kind: SYMBOL_KINDS.DATASET,
          range: nodeToRange(node, docText),
          ...libField ? { contextLibrary: libField.text } : {}
        };
      }
      if (parent?.type === NODE_TYPES.data_reference) {
        const children = parent.children;
        if (children.length >= 3 && children[1].type === ".") {
          if (children[0].startIndex === node.startIndex) {
            return {
              name: node.text,
              kind: SYMBOL_KINDS.LIBRARY,
              range: nodeToRange(node, docText)
            };
          }
          if (children[2].startIndex === node.startIndex) {
            return {
              name: node.text,
              kind: SYMBOL_KINDS.DATASET,
              range: nodeToRange(node, docText),
              contextLibrary: children[0].text
            };
          }
        } else if (children[0]?.startIndex === node.startIndex) {
          return {
            name: node.text,
            kind: SYMBOL_KINDS.DATASET,
            range: nodeToRange(node, docText)
          };
        }
      }
      if (parent?.type === "dotted_identifier" && isDottedDataSetRefContext(parent)) {
        const baseField = parent.childForFieldName("base");
        const memberField = parent.childForFieldName("member");
        if (baseField?.startIndex === node.startIndex) {
          return {
            name: node.text,
            kind: SYMBOL_KINDS.LIBRARY,
            range: nodeToRange(node, docText)
          };
        }
        if (memberField?.startIndex === node.startIndex) {
          return {
            name: node.text,
            kind: SYMBOL_KINDS.DATASET,
            range: nodeToRange(node, docText),
            ...baseField ? { contextLibrary: baseField.text } : {}
          };
        }
      }
      if (isSqlTableRefNode(parent)) {
        const prev = node.previousSibling;
        const next = node.nextSibling;
        if (next?.type === ".") {
          return {
            name: node.text,
            kind: SYMBOL_KINDS.LIBRARY,
            range: nodeToRange(node, docText)
          };
        }
        if (prev?.type === ".") {
          const libNode = prev.previousSibling;
          return {
            name: node.text,
            kind: SYMBOL_KINDS.DATASET,
            range: nodeToRange(node, docText),
            ...libNode?.type === NODE_TYPES.identifier ? { contextLibrary: libNode.text } : {}
          };
        }
      }
      if (isColorValueAtNode(node)) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.COLOR,
          range: nodeToRange(node, docText)
        };
      }
      if (parent?.type === NODE_TYPES.options_statement || (parent?.type === NODE_TYPES.libname_statement || parent?.type === NODE_TYPES.filename_statement) && parent.childForFieldName("name")?.startIndex !== node.startIndex) {
        const kwNode = parent.children[0];
        const prev = node.previousSibling;
        if (!prev || prev.type !== "=") {
          return {
            name: node.text,
            kind: SYMBOL_KINDS.OPTION,
            range: nodeToRange(node, docText),
            contextProc: procCtx,
            contextStmt: kwNode?.text
          };
        }
      }
      const stmtAncestor = nearestStatementAncestor(node);
      if (stmtAncestor && stmtAncestor.type !== NODE_TYPES.assignment_statement && stmtAncestor.type !== "sum_statement" && stmtAncestor.type !== "expression_statement" && stmtAncestor.startIndex === node.startIndex && loadCatalogDataStmt(node.text.toUpperCase())) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.STATEMENT,
          range: nodeToRange(node, docText),
          contextProc: procCtx
        };
      }
      if (stmtAncestor && isProcOptionBearingStatement(stmtAncestor) && node.startIndex > stmtAncestor.startIndex) {
        const stmtKw = getProcStatementKeywordName(stmtAncestor);
        if (node.nextSibling?.type === "=" && node.previousSibling?.type !== "=") {
          return {
            name: node.text,
            kind: SYMBOL_KINDS.OPTION,
            range: nodeToRange(node, docText),
            contextProc: procCtx,
            contextStmt: stmtKw
          };
        }
        if (procCtx && stmtKw && node.previousSibling?.type !== "=" && hasSlashBeforeNode(stmtAncestor, node)) {
          const data = loadCatalogData();
          const upper = node.text.toUpperCase();
          const opts = getProcStatementOptions(procCtx, stmtKw, data);
          const isProcOpt = opts.some((o) => o.name.replace(/=+$/, "").toUpperCase() === upper) || data.statisticsKeywords.has(upper);
          if (isProcOpt) {
            return {
              name: node.text,
              kind: SYMBOL_KINDS.OPTION,
              range: nodeToRange(node, docText),
              contextProc: procCtx,
              contextStmt: stmtKw
            };
          }
        }
      }
      if (isInsideDataOrFcmpStep(node) && !isInDataSetRef(node)) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.DATA_VARIABLE,
          range: nodeToRange(node, docText)
        };
      }
      const macroEntry = symbolIndex3.lookup(node.text).find((e) => e.kind === SYMBOL_KINDS.MACRO);
      if (macroEntry) {
        return { name: node.text, kind: SYMBOL_KINDS.MACRO, range: nodeToRange(node, docText) };
      }
      if (PROC_CATALOG[node.text.toUpperCase()]) {
        return { name: node.text, kind: SYMBOL_KINDS.PROC, range: nodeToRange(node, docText) };
      }
      if (FUNCTION_CATALOG[node.text.toUpperCase()] && !stmtAncestor) {
        return { name: node.text, kind: SYMBOL_KINDS.FUNCTION, range: nodeToRange(node, docText) };
      }
      if (isKeyword(node.text)) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.KEYWORD,
          range: nodeToRange(node, docText),
          contextProc: procCtx
        };
      }
    }
    if (node.type === NODE_TYPES.proc_name) {
      return { name: node.text, kind: SYMBOL_KINDS.PROC, range: nodeToRange(node, docText) };
    }
    if (node.type === NODE_TYPES.function_call) {
      const nameNode = node.childForFieldName("name") ?? node.children.find((c) => c.isNamed);
      const name = nameNode?.text ?? "";
      if (name && (rawNode === node || rawNode.startIndex === nameNode?.startIndex)) {
        return { name, kind: SYMBOL_KINDS.FUNCTION, range: nodeToRange(nameNode ?? node, docText) };
      }
    }
    if (node.type === NODE_TYPES.macro_function_call || node.type === NODE_TYPES.macro_quoting_function) {
      const nameNode = node.childForFieldName("name") ?? node.children.find((c) => c.isNamed);
      const rawName = (nameNode?.text ?? "").trim();
      const name = rawName.startsWith("%") ? rawName.slice(1) : rawName;
      if (name && (rawNode === node || rawNode.startIndex === nameNode?.startIndex)) {
        return { name, kind: SYMBOL_KINDS.MACRO_FUNCTION, range: cleanNodeRange(node, docText) };
      }
    }
  }
  const docLines = docText.split(/\r?\n/);
  const lineText = docLines[row] ?? "";
  const macroPattern = /%([a-zA-Z_][a-zA-Z0-9_]*)/g;
  let match;
  while ((match = macroPattern.exec(lineText)) !== null) {
    const matchStart = match.index;
    const matchEnd = match.index + match[0].length;
    const nameStart = matchStart + 1;
    if (col >= nameStart && col < matchEnd) {
      const macroName = match[1];
      const entries = symbolIndex3.lookup(macroName);
      const macroEntry = entries.find((e) => e.kind === SYMBOL_KINDS.MACRO);
      if (macroEntry) {
        return {
          name: macroName,
          kind: SYMBOL_KINDS.MACRO,
          range: {
            start: tsPointToLsp({ row, column: matchStart }, docText),
            end: tsPointToLsp({ row, column: matchEnd }, docText)
          }
        };
      }
    }
  }
  return null;
}
function isKeyword(text) {
  const upper = text.toUpperCase();
  return SAS_KEYWORDS.some((kw) => kw.toUpperCase() === upper);
}
var COLOR_OPTION_KEY_RE = /^(?:c|color|bcolor|cback|ctext|cframe|coutline|cfill|cbypass|caxis|cby|cfreq|chigh|clow|cpattern|csymbol|cborder|ci|cv|ca|cb|cf|ch|co|cp|cs|ct|foreground|background|backgroundcolor|bordercolor|linecolor|fillcolor|textcolor|markercolor|datacolors|datacontrastcolors|colormodel)$/i;
var sasColorNameSetCache = null;
function getSasColorNameSet() {
  if (!sasColorNameSetCache) {
    sasColorNameSetCache = new Set(
      loadCatalogData().sasColors.map((c) => c.name.toUpperCase())
    );
  }
  return sasColorNameSetCache;
}
function isColorValueAtNode(node) {
  if (node.nextSibling?.type === "=") return false;
  if (isInsideDataOrFcmpStep(node) && node.parent?.type === NODE_TYPES.assignment_statement) {
    return false;
  }
  const text = node.text;
  const isKnownColor = /^cx[0-9a-f]{6}$/i.test(text) || getSasColorNameSet().has(text.toUpperCase());
  if (!isKnownColor) return false;
  if (/^cx[0-9a-f]{6}$/i.test(text)) return true;
  if (node.previousSibling?.type === "=") {
    const keyNode = node.previousSibling.previousSibling;
    if (keyNode && COLOR_OPTION_KEY_RE.test(keyNode.text)) return true;
  }
  let prev = node.previousSibling;
  let depth = 0;
  while (prev) {
    if (prev.type === ")") depth++;
    else if (prev.type === "(") {
      if (depth === 0) {
        if (prev.previousSibling?.type === "=") {
          const keyNode = prev.previousSibling.previousSibling;
          if (keyNode && COLOR_OPTION_KEY_RE.test(keyNode.text)) return true;
        }
        break;
      }
      depth--;
    }
    prev = prev.previousSibling;
  }
  return false;
}
var PROC_OPT_BEARING_STATEMENTS = /* @__PURE__ */ new Set([
  NODE_TYPES.proc_statement,
  "model_statement",
  NODE_TYPES.proc_output_statement,
  "freq_tables_statement",
  "report_define_statement",
  "report_break_statement",
  "report_rbreak_statement",
  NODE_TYPES.cas_statement,
  NODE_TYPES.caslib_statement
]);
function isProcOptionBearingStatement(stmt) {
  return PROC_OPT_BEARING_STATEMENTS.has(stmt.type);
}
function getProcStatementKeywordName(stmt) {
  const kwNode = stmt.childForFieldName("keyword");
  if (kwNode) return kwNode.text;
  if (stmt.type === "model_statement") return "MODEL";
  if (stmt.type === NODE_TYPES.proc_output_statement) return "OUTPUT";
  if (stmt.type === "freq_tables_statement") return "TABLES";
  if (stmt.type === "report_define_statement") return "DEFINE";
  if (stmt.type === "report_break_statement") return "BREAK";
  if (stmt.type === "report_rbreak_statement") return "RBREAK";
  return stmt.children[0]?.text;
}
function hasSlashBeforeNode(stmt, target) {
  for (const ch of stmt.children) {
    if (ch.startIndex >= target.startIndex) break;
    if (ch.type === "/") return true;
  }
  return false;
}
function loadCatalogDataStmt(upperName) {
  return loadCatalogData().pubsdataStatements.get(upperName);
}
var NAVIGABLE_KINDS = /* @__PURE__ */ new Set([
  SYMBOL_KINDS.MACRO,
  SYMBOL_KINDS.VARIABLE,
  SYMBOL_KINDS.PARAMETER,
  SYMBOL_KINDS.DATASET,
  SYMBOL_KINDS.LIBRARY,
  SYMBOL_KINDS.FCMP_FUNCTION,
  SYMBOL_KINDS.DATA_VARIABLE,
  SYMBOL_KINDS.TEMPLATE,
  SYMBOL_KINDS.FILENAME,
  SYMBOL_KINDS.IML_MODULE
]);
function identifyNavigationSymbol(position, document, rootNode, symbolIndex3) {
  const symbol = identifyCursorSymbol(position, document, rootNode, symbolIndex3);
  if (!symbol) return null;
  if (symbol.kind === SYMBOL_KINDS.FUNCTION && symbolIndex3.lookup(symbol.name).some((e) => e.kind === SYMBOL_KINDS.FCMP_FUNCTION)) {
    return { ...symbol, kind: SYMBOL_KINDS.FCMP_FUNCTION };
  }
  return NAVIGABLE_KINDS.has(symbol.kind) ? symbol : null;
}
var ZONE_NODE_TYPES = {
  [NODE_TYPES.data_step]: "data",
  [NODE_TYPES.fcmp_function_block]: "data",
  [NODE_TYPES.fcmp_subroutine_block]: "data",
  [NODE_TYPES.proc_step]: "proc",
  [NODE_TYPES.gtl_define_block]: "proc",
  [NODE_TYPES.template_define_block]: "proc",
  [NODE_TYPES.macro_definition]: "macro",
  [NODE_TYPES.macro_do_block]: "macro"
};
function classifyZone(ancestors) {
  for (const node of ancestors) {
    const zone = ZONE_NODE_TYPES[node.type];
    if (zone) return zone;
  }
  return "global";
}
function enclosingStatementInfo(ancestors, docText, position) {
  let stmtNode;
  for (const a of ancestors) {
    if (a.isNamed && a.type.endsWith("_statement")) {
      stmtNode = a;
      break;
    }
  }
  if (!stmtNode) {
    return { afterSlash: false, afterEquals: false };
  }
  let stmtName;
  const kwNode = stmtNode.childForFieldName("keyword");
  if (kwNode) {
    stmtName = normalizeNumberedStatement(kwNode.text);
  } else {
    const first = stmtNode.children[0];
    if (first && /^[a-zA-Z_%][a-zA-Z0-9_]*$/.test(first.text)) {
      stmtName = normalizeNumberedStatement(first.text);
    }
  }
  const lines = docText.split(/\r?\n/);
  const startRow = stmtNode.startPosition.row;
  const startCol = stmtNode.startPosition.column;
  const curRow = position.line;
  const curCol = position.character;
  let slice = "";
  for (let r = startRow; r <= curRow && r < lines.length; r++) {
    const line = lines[r] ?? "";
    const from = r === startRow ? startCol : 0;
    const to = r === curRow ? curCol : line.length;
    slice += line.slice(from, to) + (r < curRow ? "\n" : "");
  }
  const cleaned = slice.replace(/'([^']|'')*'/g, "''").replace(/"([^"]|"")*"/g, '""');
  const afterSlash = cleaned.includes("/");
  let insideParensOfOption;
  let depth = 0;
  for (let i = cleaned.length - 1; i >= 0; i--) {
    const ch = cleaned[i];
    if (ch === ")") depth++;
    else if (ch === "(") {
      if (depth === 0) {
        const before = cleaned.slice(0, i);
        const m = before.match(/([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*$/);
        if (m) insideParensOfOption = m[1].toUpperCase();
        break;
      }
      depth--;
    }
  }
  const eqMatch = cleaned.match(/([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*([a-zA-Z0-9_]*)$/);
  const afterEquals = Boolean(eqMatch);
  const currentOption = eqMatch ? eqMatch[1].toUpperCase() : insideParensOfOption;
  return {
    stmtName,
    afterSlash,
    currentOption,
    afterEquals,
    insideParensOfOption
  };
}

// src/navigation.ts
function readDocumentText(uri, documents2) {
  const open = documents2.get(uri);
  if (open) return open.getText();
  if (!uri.startsWith("file:")) return void 0;
  try {
    const fsPath = URI.parse(uri).fsPath;
    return fs3.readFileSync(fsPath, "utf8");
  } catch {
    return void 0;
  }
}
function sliceRangeText(text, range) {
  const lines = text.split(/\r?\n/);
  const startLine = range.start.line;
  const endLine = range.end.line;
  if (startLine < 0 || startLine >= lines.length) return "";
  if (startLine === endLine) {
    return lines[startLine].slice(range.start.character, range.end.character);
  }
  const parts = [lines[startLine].slice(range.start.character)];
  for (let l = startLine + 1; l < endLine && l < lines.length; l++) {
    parts.push(lines[l]);
  }
  if (endLine < lines.length) {
    parts.push(lines[endLine].slice(0, range.end.character));
  }
  return parts.join("\n");
}
function stripSigilsFromRange(range, text) {
  if (!text) return range;
  const raw = sliceRangeText(text, range);
  let startOffset = 0;
  while (startOffset < raw.length && (raw[startOffset] === "%" || raw[startOffset] === "&" || /\s/.test(raw[startOffset]))) {
    startOffset++;
  }
  let endTrim = 0;
  if (raw.endsWith(".") && raw.length - startOffset > 1) {
    endTrim = 1;
  }
  if (startOffset === 0 && endTrim === 0) return range;
  return {
    start: { line: range.start.line, character: range.start.character + startOffset },
    end: { line: range.end.line, character: range.end.character - endTrim }
  };
}
var BUILTIN_LIBRARIES = /* @__PURE__ */ new Set([
  "WORK",
  "SASHELP",
  "SASUSER",
  "MAPS",
  "MAPSSAS",
  "MAPSGFK"
]);
function findEnclosingDataOrFcmpStep(node) {
  let cur = node;
  while (cur) {
    if (cur.type === NODE_TYPES.data_step || cur.type === NODE_TYPES.fcmp_function_block || cur.type === NODE_TYPES.fcmp_subroutine_block) {
      return cur;
    }
    cur = cur.parent;
  }
  return null;
}
function sameRange(a, b) {
  return a.start.line === b.start.line && a.start.character === b.start.character && a.end.line === b.end.line && a.end.character === b.end.character;
}
function findDataVariableOccurrencesInStep(stepNode, varName, sourceText) {
  const targetLower = varName.toLowerCase();
  const out = [];
  function walk(node) {
    if (node !== stepNode) {
      if (node.type === NODE_TYPES.macro_definition || node.type === NODE_TYPES.proc_step || node.type === NODE_TYPES.data_step || node.type === NODE_TYPES.data_name || node.type === NODE_TYPES.data_reference || node.type === NODE_TYPES.proc_option_key || node.type === NODE_TYPES.data_set_option_key || node.type === NODE_TYPES.macro_variable_reference) {
        return;
      }
    }
    if (node.type === NODE_TYPES.identifier && node.text.toLowerCase() === targetLower) {
      const parent = node.parent;
      if ((parent?.type === NODE_TYPES.function_call || parent?.type === NODE_TYPES.call_statement) && parent.childForFieldName("name")?.startIndex === node.startIndex) {
        return;
      }
      if (parent?.type === "method_call" && parent.childForFieldName("method")?.startIndex === node.startIndex) {
        return;
      }
      if (parent?.type === NODE_TYPES.attrib_statement && node.previousSibling?.type === "=") {
        return;
      }
      let isWrite = false;
      if ((parent?.type === NODE_TYPES.assignment_statement || parent?.type === "sum_statement") && (parent.childForFieldName("target")?.startIndex === node.startIndex || parent.children[0]?.startIndex === node.startIndex)) {
        isWrite = true;
      } else if (parent?.type === NODE_TYPES.do_block && parent.children[1]?.startIndex === node.startIndex && parent.children[2]?.type === "=") {
        isWrite = true;
      } else if (parent?.type === NODE_TYPES.length_statement || parent?.type === NODE_TYPES.format_statement || parent?.type === NODE_TYPES.informat_statement || parent?.type === NODE_TYPES.retain_statement || parent?.type === "input_statement") {
        isWrite = true;
      } else if (parent?.type === NODE_TYPES.label_statement && node.nextSibling?.type === "=") {
        isWrite = true;
      } else if (parent?.type === NODE_TYPES.attrib_statement && node.previousSibling?.type !== "=") {
        isWrite = true;
      } else if (parent?.type === NODE_TYPES.array_statement && parent.children.find((c) => c.type === NODE_TYPES.identifier)?.startIndex === node.startIndex) {
        isWrite = true;
      } else if (parent?.type === NODE_TYPES.fcmp_function_block || parent?.type === NODE_TYPES.fcmp_subroutine_block) {
        isWrite = true;
      }
      out.push({ range: nodeToRange(node, sourceText), isWrite });
      return;
    }
    for (const child of node.children) {
      walk(child);
    }
  }
  walk(stepNode);
  return out;
}
function handleDefinition(params, symbolIndex3, documents2, parser3) {
  const doc = documents2.get(params.textDocument.uri);
  if (!doc) return null;
  const text = doc.getText();
  const tree = parser3.parse(text);
  if (!tree) return null;
  const cursor = identifyNavigationSymbol(params.position, doc, tree.rootNode, symbolIndex3);
  if (!cursor) return null;
  if (cursor.kind === SYMBOL_KINDS.DATA_VARIABLE) {
    const pt = lspPosToTsPoint(params.position, text);
    const node = findNodeAtPosition(tree.rootNode, pt.row, pt.column);
    const step = findEnclosingDataOrFcmpStep(node);
    if (!step) return null;
    const occs = findDataVariableOccurrencesInStep(step, cursor.name, text);
    const defOcc = occs.find((o) => o.isWrite) ?? occs[0];
    if (!defOcc || sameRange(defOcc.range, cursor.range)) return null;
    return [{ uri: params.textDocument.uri, range: defOcc.range }];
  }
  const definitions = symbolIndex3.lookup(cursor.name).filter(
    (e) => e.kind === cursor.kind
  );
  if (definitions.length === 0) return null;
  return definitions.map((d) => ({ uri: d.uri, range: d.range }));
}
function handleReferences(params, symbolIndex3, documents2, parser3) {
  const doc = documents2.get(params.textDocument.uri);
  if (!doc) return null;
  const text = doc.getText();
  const tree = parser3.parse(text);
  if (!tree) return null;
  const cursor = identifyNavigationSymbol(params.position, doc, tree.rootNode, symbolIndex3);
  if (!cursor) return null;
  if (cursor.kind === SYMBOL_KINDS.DATA_VARIABLE) {
    const pt = lspPosToTsPoint(params.position, text);
    const node = findNodeAtPosition(tree.rootNode, pt.row, pt.column);
    const step = findEnclosingDataOrFcmpStep(node);
    if (!step) return null;
    const occs = findDataVariableOccurrencesInStep(step, cursor.name, text);
    const filtered = params.context.includeDeclaration ? occs : occs.filter((o) => !o.isWrite);
    return filtered.length > 0 ? filtered.map((o) => ({ uri: params.textDocument.uri, range: o.range })) : null;
  }
  const getText = (uri) => readDocumentText(uri, documents2);
  const parseText = (t) => parser3.parse(t)?.rootNode ?? null;
  const refs = symbolIndex3.findReferences(cursor.name, cursor.kind, getText, parseText);
  return refs.length > 0 ? refs : null;
}
function handleRename(params, symbolIndex3, documents2, parser3) {
  const doc = documents2.get(params.textDocument.uri);
  if (!doc) return null;
  const text = doc.getText();
  const tree = parser3.parse(text);
  if (!tree) return null;
  const cursor = identifyNavigationSymbol(params.position, doc, tree.rootNode, symbolIndex3);
  if (!cursor) return null;
  const newName = params.newName;
  const changesByUri = {};
  const seenEdits = /* @__PURE__ */ new Set();
  const pushEdit = (uri, edit) => {
    const key = `${uri}:${edit.range.start.line}:${edit.range.start.character}:${edit.range.end.line}:${edit.range.end.character}`;
    if (seenEdits.has(key)) return;
    seenEdits.add(key);
    if (!changesByUri[uri]) changesByUri[uri] = [];
    changesByUri[uri].push(edit);
  };
  if (cursor.kind === SYMBOL_KINDS.DATA_VARIABLE) {
    const pt = lspPosToTsPoint(params.position, text);
    const node = findNodeAtPosition(tree.rootNode, pt.row, pt.column);
    const step = findEnclosingDataOrFcmpStep(node);
    if (!step) return null;
    for (const occ of findDataVariableOccurrencesInStep(step, cursor.name, text)) {
      pushEdit(params.textDocument.uri, { range: occ.range, newText: newName });
    }
    return Object.keys(changesByUri).length > 0 ? { changes: changesByUri } : null;
  }
  const getText = (uri) => readDocumentText(uri, documents2);
  const parseText = (t) => parser3.parse(t)?.rootNode ?? null;
  const locations = symbolIndex3.findReferences(cursor.name, cursor.kind, getText, parseText);
  for (const loc of locations) {
    const targetText = getText(loc.uri);
    const cleanRange = stripSigilsFromRange(loc.range, targetText);
    pushEdit(loc.uri, {
      range: cleanRange,
      newText: newName
    });
  }
  if (cursor.kind === SYMBOL_KINDS.MACRO) {
    const definitions = symbolIndex3.lookup(cursor.name).filter((e) => e.kind === SYMBOL_KINDS.MACRO);
    for (const def of definitions) {
      const defText = getText(def.uri);
      if (defText === void 0) continue;
      const defTree = parser3.parse(defText);
      if (!defTree) continue;
      const macros = findNodesByType(defTree.rootNode, NODE_TYPES.macro_definition);
      for (const macro of macros) {
        const nameNode = macro.childForFieldName("name");
        if (nameNode && nameNode.text.toLowerCase() === cursor.name.toLowerCase()) {
          for (let i = 0; i < macro.childCount; i++) {
            const child = macro.child(i);
            if (child?.type === "%mend") {
              for (let j = i + 1; j < macro.childCount; j++) {
                const sibling = macro.child(j);
                if (sibling?.type === NODE_TYPES.identifier) {
                  pushEdit(def.uri, {
                    range: nodeToRange(sibling, defText),
                    newText: newName
                  });
                }
                if (sibling?.type === ";") break;
              }
              break;
            }
          }
        }
      }
    }
  }
  return Object.keys(changesByUri).length > 0 ? { changes: changesByUri } : null;
}
function handlePrepareRename(params, symbolIndex3, documents2, parser3) {
  const doc = documents2.get(params.textDocument.uri);
  if (!doc) return null;
  const text = doc.getText();
  const tree = parser3.parse(text);
  if (!tree) return null;
  const cursor = identifyNavigationSymbol(params.position, doc, tree.rootNode, symbolIndex3);
  if (!cursor) return null;
  if (cursor.name.toLowerCase().startsWith("sys")) {
    const entries = symbolIndex3.lookup(cursor.name);
    const isAuto = entries.length === 0 || entries.every((e) => e.scope === "builtin");
    if (isAuto) return null;
  }
  if (cursor.kind === SYMBOL_KINDS.LIBRARY && BUILTIN_LIBRARIES.has(cursor.name.toUpperCase())) {
    return null;
  }
  return {
    range: stripSigilsFromRange(cursor.range, text),
    placeholder: cursor.name
  };
}
function handleDocumentHighlight(params, symbolIndex3, documents2, parser3) {
  const doc = documents2.get(params.textDocument.uri);
  if (!doc) return null;
  const text = doc.getText();
  const tree = parser3.parse(text);
  if (!tree) return null;
  const cursor = identifyNavigationSymbol(params.position, doc, tree.rootNode, symbolIndex3);
  if (!cursor) return null;
  if (cursor.kind === SYMBOL_KINDS.DATA_VARIABLE) {
    const pt = lspPosToTsPoint(params.position, text);
    const node = findNodeAtPosition(tree.rootNode, pt.row, pt.column);
    const step = findEnclosingDataOrFcmpStep(node);
    if (!step) return null;
    const occs = findDataVariableOccurrencesInStep(step, cursor.name, text);
    return occs.length > 0 ? occs.map((o) => ({
      range: o.range,
      kind: o.isWrite ? import_node3.DocumentHighlightKind.Write : import_node3.DocumentHighlightKind.Read
    })) : null;
  }
  const uri = params.textDocument.uri;
  const defs = symbolIndex3.lookup(cursor.name).filter((e) => e.kind === cursor.kind && e.uri === uri);
  const refs = symbolIndex3.findReferences(
    cursor.name,
    cursor.kind,
    (u) => u === uri ? text : void 0,
    (t) => parser3.parse(t)?.rootNode ?? null
  );
  const inFile = refs.filter((r) => r.uri === uri);
  if (inFile.length === 0) return null;
  return inFile.map((loc) => {
    const isDef = defs.some((d) => sameRange(d.range, loc.range));
    return {
      range: loc.range,
      kind: isDef ? import_node3.DocumentHighlightKind.Write : import_node3.DocumentHighlightKind.Read
    };
  });
}
function collectDocumentSymbols(container, sourceText, insideMacro) {
  const symbols = [];
  for (const child of container.children) {
    if (child.type === NODE_TYPES.macro_definition) {
      const nameNode = child.childForFieldName("name");
      if (nameNode) {
        const paramsNode = child.childForFieldName("params");
        const paramParts = [];
        if (paramsNode) {
          for (const pc of paramsNode.children) {
            if (pc.type === NODE_TYPES.macro_parameter) {
              paramParts.push(pc.text);
            }
          }
        }
        const children = collectDocumentSymbols(child, sourceText, true);
        symbols.push({
          name: `%macro ${nameNode.text}`,
          ...paramParts.length > 0 ? { detail: `(${paramParts.join(", ")})` } : {},
          kind: import_node3.SymbolKind.Function,
          range: nodeToRange(child, sourceText),
          selectionRange: nodeToRange(nameNode, sourceText),
          ...children.length > 0 ? { children } : {}
        });
      }
      continue;
    }
    if (child.type === NODE_TYPES.data_step) {
      for (const dataNameNode of child.childrenForFieldName("name")) {
        symbols.push({
          name: `DATA ${dataNameNode.text}`,
          kind: import_node3.SymbolKind.Struct,
          range: nodeToRange(child, sourceText),
          selectionRange: nodeToRange(dataNameNode, sourceText)
        });
      }
      continue;
    }
    if (child.type === NODE_TYPES.proc_step) {
      const inner = child.children.find((c) => /^proc_.+_step$/.test(c.type)) ?? child;
      const nameNode = inner.childForFieldName("name");
      const procLabel = nameNode ? nameNode.text.toUpperCase() : "STEP";
      const children = collectDocumentSymbols(inner, sourceText, insideMacro);
      symbols.push({
        name: `PROC ${procLabel}`,
        kind: import_node3.SymbolKind.Class,
        range: nodeToRange(child, sourceText),
        selectionRange: nameNode ? nodeToRange(nameNode, sourceText) : nodeToRange(child, sourceText),
        ...children.length > 0 ? { children } : {}
      });
      continue;
    }
    if (child.type === NODE_TYPES.fcmp_function_block || child.type === NODE_TYPES.fcmp_subroutine_block) {
      const nameNode = child.childForFieldName("name");
      if (nameNode) {
        symbols.push({
          name: nameNode.text,
          detail: child.type === NODE_TYPES.fcmp_function_block ? "FCMP function" : "FCMP subroutine",
          kind: import_node3.SymbolKind.Function,
          range: nodeToRange(child, sourceText),
          selectionRange: nodeToRange(nameNode, sourceText)
        });
      }
      continue;
    }
    if (child.type === NODE_TYPES.gtl_define_block) {
      const nameNode = child.childForFieldName("name");
      if (nameNode) {
        symbols.push({
          name: nameNode.text,
          detail: "GTL template",
          kind: import_node3.SymbolKind.Struct,
          range: nodeToRange(child, sourceText),
          selectionRange: nodeToRange(nameNode, sourceText)
        });
      }
      continue;
    }
    if (child.type === NODE_TYPES.template_define_block) {
      const kindNode = child.childForFieldName("kind");
      const nameNode = child.childForFieldName("name");
      if (nameNode) {
        const kindStr = kindNode ? kindNode.text.toUpperCase() : "TEMPLATE";
        const children = collectDocumentSymbols(child, sourceText, insideMacro);
        symbols.push({
          name: `DEFINE ${kindStr} ${nameNode.text}`,
          kind: import_node3.SymbolKind.Struct,
          range: nodeToRange(child, sourceText),
          selectionRange: nodeToRange(nameNode, sourceText),
          ...children.length > 0 ? { children } : {}
        });
      }
      continue;
    }
    if (child.type === NODE_TYPES.ds2_block) {
      const kwTok = child.children[0]?.text?.toUpperCase() ?? "DS2";
      const nameNode = child.childForFieldName("name") ?? child.children.find((c) => c.type === NODE_TYPES.data_name);
      const children = collectDocumentSymbols(child, sourceText, insideMacro);
      if (nameNode) {
        symbols.push({
          name: `${kwTok} ${nameNode.text}`,
          kind: kwTok === "METHOD" ? import_node3.SymbolKind.Method : import_node3.SymbolKind.Struct,
          range: nodeToRange(child, sourceText),
          selectionRange: nodeToRange(nameNode, sourceText),
          ...children.length > 0 ? { children } : {}
        });
      }
      continue;
    }
    if (child.type === NODE_TYPES.rsubmit_block) {
      const children = collectDocumentSymbols(child, sourceText, insideMacro);
      symbols.push({
        name: "RSUBMIT",
        kind: import_node3.SymbolKind.Module,
        range: nodeToRange(child, sourceText),
        selectionRange: nodeToRange(child.children[0] ?? child, sourceText),
        ...children.length > 0 ? { children } : {}
      });
      continue;
    }
    if (child.type === NODE_TYPES.iml_module_block) {
      const nameNode = child.children.find((c) => c.type === NODE_TYPES.identifier);
      if (nameNode) {
        symbols.push({
          name: `START ${nameNode.text}`,
          detail: "IML module",
          kind: import_node3.SymbolKind.Function,
          range: nodeToRange(child, sourceText),
          selectionRange: nodeToRange(nameNode, sourceText)
        });
      }
      continue;
    }
    if (child.type === "format_value_statement") {
      const kwText = child.children[0]?.text?.toUpperCase() ?? "VALUE";
      let isChar = false;
      for (let i = 1; i < child.children.length; i++) {
        const ch = child.children[i];
        if (ch.type === "$") {
          isChar = true;
          continue;
        }
        if (ch.type === NODE_TYPES.identifier) {
          symbols.push({
            name: `${kwText} ${isChar ? `$${ch.text}` : ch.text}`,
            detail: "custom format",
            kind: import_node3.SymbolKind.TypeParameter,
            range: nodeToRange(child, sourceText),
            selectionRange: nodeToRange(ch, sourceText)
          });
          break;
        }
      }
      continue;
    }
    if (child.type === NODE_TYPES.libname_statement) {
      const nameNode = child.childForFieldName("name");
      if (nameNode) {
        symbols.push({
          name: `LIBNAME ${nameNode.text}`,
          kind: import_node3.SymbolKind.Namespace,
          range: nodeToRange(child, sourceText),
          selectionRange: nodeToRange(nameNode, sourceText)
        });
      }
      continue;
    }
    if (child.type === NODE_TYPES.filename_statement) {
      const nameNode = child.childForFieldName("name");
      if (nameNode) {
        symbols.push({
          name: `FILENAME ${nameNode.text}`,
          kind: import_node3.SymbolKind.File,
          range: nodeToRange(child, sourceText),
          selectionRange: nodeToRange(nameNode, sourceText)
        });
      }
      continue;
    }
    if (child.type === NODE_TYPES.macro_let_statement && !insideMacro) {
      const nameNode = child.childForFieldName("name");
      if (nameNode) {
        symbols.push({
          name: `%LET ${nameNode.text}`,
          kind: import_node3.SymbolKind.Variable,
          range: nodeToRange(child, sourceText),
          selectionRange: nodeToRange(nameNode, sourceText)
        });
      }
      continue;
    }
    if (child.childCount > 0) {
      symbols.push(...collectDocumentSymbols(child, sourceText, insideMacro));
    }
  }
  return symbols;
}
function handleDocumentSymbols(params, documents2, parser3) {
  const doc = documents2.get(params.textDocument.uri);
  if (!doc) return null;
  const text = doc.getText();
  const tree = parser3.parse(text);
  if (!tree) return null;
  return collectDocumentSymbols(tree.rootNode, text, false);
}
function handleWorkspaceSymbols(params, symbolIndex3) {
  const query = (params.query ?? "").trim().toLowerCase();
  const all = symbolIndex3.getAllSymbols();
  const results = [];
  for (const entry of all) {
    if (query && !entry.name.toLowerCase().includes(query)) continue;
    let kind = import_node3.SymbolKind.Variable;
    if (entry.kind === SYMBOL_KINDS.MACRO) kind = import_node3.SymbolKind.Function;
    else if (entry.kind === SYMBOL_KINDS.DATASET) kind = import_node3.SymbolKind.Struct;
    else if (entry.kind === SYMBOL_KINDS.LIBRARY) kind = import_node3.SymbolKind.Namespace;
    results.push({
      name: entry.name,
      kind,
      location: { uri: entry.uri, range: entry.range },
      ...entry.scope ? { containerName: entry.scope } : {}
    });
  }
  return results;
}

// src/folding.ts
var import_node4 = __toESM(require_node3(), 1);
var FOLDABLE_BLOCK_TYPES = /* @__PURE__ */ new Set([
  NODE_TYPES.data_step,
  NODE_TYPES.proc_step,
  NODE_TYPES.macro_definition,
  NODE_TYPES.do_block,
  NODE_TYPES.macro_do_block,
  NODE_TYPES.select_statement,
  NODE_TYPES.fcmp_function_block,
  NODE_TYPES.fcmp_subroutine_block,
  NODE_TYPES.gtl_define_block,
  NODE_TYPES.gtl_begingraph_block,
  NODE_TYPES.gtl_layout_block,
  NODE_TYPES.gtl_attrmap_block,
  NODE_TYPES.gtl_container_block,
  NODE_TYPES.template_define_block,
  NODE_TYPES.report_compute_statement,
  NODE_TYPES.ds2_block,
  NODE_TYPES.submit_block,
  NODE_TYPES.rsubmit_block,
  NODE_TYPES.iml_module_block
]);
var FOLDABLE_COMMENT_TYPES = /* @__PURE__ */ new Set([
  NODE_TYPES.block_comment,
  NODE_TYPES.macro_comment
]);
var REGION_START_RE = /^\s*(?:\/\*|%\*|\*)\s*#?region\b/i;
var REGION_END_RE = /^\s*(?:\/\*|%\*|\*)\s*#?endregion\b/i;
function computeFoldingRanges(rootNode, text) {
  const ranges = [];
  const seen = /* @__PURE__ */ new Set();
  const pushRange = (startLine, endLine, kind) => {
    if (endLine <= startLine) return;
    const key = `${startLine}:${endLine}:${kind ?? ""}`;
    if (seen.has(key)) return;
    seen.add(key);
    ranges.push(kind ? { startLine, endLine, kind } : { startLine, endLine });
  };
  function walk(node) {
    if (FOLDABLE_BLOCK_TYPES.has(node.type)) {
      pushRange(node.startPosition.row, node.endPosition.row);
    } else if (FOLDABLE_COMMENT_TYPES.has(node.type)) {
      pushRange(node.startPosition.row, node.endPosition.row, import_node4.FoldingRangeKind.Comment);
    }
    for (const child of node.children) {
      walk(child);
    }
  }
  walk(rootNode);
  const lines = text.split(/\r?\n/);
  const regionStack = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (REGION_START_RE.test(line)) {
      regionStack.push(i);
    } else if (REGION_END_RE.test(line) && regionStack.length > 0) {
      const start = regionStack.pop();
      pushRange(start, i, import_node4.FoldingRangeKind.Region);
    }
  }
  ranges.sort((a, b) => a.startLine - b.startLine || a.endLine - b.endLine);
  return ranges;
}
function handleFoldingRanges(params, documents2, parser3) {
  const doc = documents2.get(params.textDocument.uri);
  if (!doc) return null;
  const text = doc.getText();
  const tree = parser3.parse(text);
  if (!tree) return null;
  return computeFoldingRanges(tree.rootNode, text);
}

// src/document-links.ts
import path2 from "node:path";
import fs4 from "node:fs";
function unquote(raw) {
  const t = raw.trim();
  if (t.length >= 2 && (t.startsWith("'") && t.endsWith("'") || t.startsWith('"') && t.endsWith('"'))) {
    const q = t[0];
    return t.slice(1, -1).replace(new RegExp(q + q, "g"), q);
  }
  return t;
}
function handleDocumentLinks(params, documents2, parser3, rootUri2) {
  const doc = documents2.get(params.textDocument.uri);
  if (!doc) return null;
  const text = doc.getText();
  const tree = parser3.parse(text);
  if (!tree) return null;
  const docDir = (() => {
    try {
      return path2.dirname(URI.parse(params.textDocument.uri).fsPath);
    } catch {
      return "";
    }
  })();
  const rootDir = (() => {
    if (!rootUri2) return "";
    try {
      return URI.parse(rootUri2).fsPath;
    } catch {
      return "";
    }
  })();
  const links = [];
  for (const inc of findNodesByType(tree.rootNode, NODE_TYPES.include_statement)) {
    for (const strNode of findNodesByType(inc, NODE_TYPES.quoted_string)) {
      const rawPath = unquote(strNode.text);
      if (!rawPath || /[&%]/.test(rawPath)) continue;
      const candidates = [];
      if (path2.isAbsolute(rawPath)) {
        candidates.push(rawPath);
      } else {
        if (docDir) candidates.push(path2.resolve(docDir, rawPath));
        if (rootDir && rootDir !== docDir) candidates.push(path2.resolve(rootDir, rawPath));
      }
      const resolved = candidates.find((c) => fs4.existsSync(c)) ?? candidates[0];
      if (!resolved) continue;
      const fullRange = nodeToRange(strNode, text);
      const innerRange = {
        start: { line: fullRange.start.line, character: fullRange.start.character + 1 },
        end: { line: fullRange.end.line, character: Math.max(fullRange.start.character + 1, fullRange.end.character - 1) }
      };
      links.push({
        range: innerRange,
        target: URI.file(resolved).toString(),
        tooltip: `Open ${rawPath}`
      });
    }
  }
  return links;
}

// src/semantic-tokens.ts
var import_node5 = __toESM(require_node3(), 1);
var SEMANTIC_TOKEN_TYPES = [
  "macro",
  "variable",
  "function",
  "type",
  "namespace",
  "class"
];
var SEMANTIC_TOKENS_LEGEND = {
  tokenTypes: [...SEMANTIC_TOKEN_TYPES],
  tokenModifiers: []
};
var TYPE_IDX = {
  macro: 0,
  variable: 1,
  function: 2,
  type: 3,
  namespace: 4,
  class: 5
};
function isInsideNonResolvingQuote2(node) {
  let cur = node.parent;
  while (cur) {
    if (cur.type === NODE_TYPES.macro_quoting_function) {
      const nameNode = cur.childForFieldName("name") ?? cur.children[0];
      const fn = (nameNode?.text ?? "").trim().toLowerCase().replace(/^%+/, "");
      if (fn === "nrstr" || fn === "nrquote" || fn === "nrbquote") return true;
    }
    cur = cur.parent;
  }
  return false;
}
function computeSemanticTokens(rootNode, symbolIndex3) {
  const tokens = [];
  const userMacros = new Set(
    symbolIndex3.getSymbolsByKind(SYMBOL_KINDS.MACRO).map((s) => s.name.toLowerCase())
  );
  const userFcmp = new Set(
    symbolIndex3.getSymbolsByKind(SYMBOL_KINDS.FCMP_FUNCTION).map((s) => s.name.toLowerCase())
  );
  const userFormats = new Set(
    symbolIndex3.getSymbolsByKind(SYMBOL_KINDS.FORMAT).map((s) => s.name.toLowerCase())
  );
  const userLibs = new Set(
    symbolIndex3.getSymbolsByKind(SYMBOL_KINDS.LIBRARY).map((s) => s.name.toLowerCase())
  );
  const macroRefRe = /&+([a-zA-Z_][a-zA-Z0-9_]*)\.?/g;
  for (const dqs of findNodesByType(rootNode, NODE_TYPES.double_quoted_string)) {
    if (isInsideNonResolvingQuote2(dqs)) continue;
    const text = dqs.text;
    const baseLine = dqs.startPosition.row;
    const baseCol = dqs.startPosition.column;
    macroRefRe.lastIndex = 0;
    let m;
    while ((m = macroRefRe.exec(text)) !== null) {
      const before = text.slice(0, m.index);
      const parts = before.split("\n");
      const line = baseLine + parts.length - 1;
      const startChar = parts.length === 1 ? baseCol + parts[0].length : parts[parts.length - 1].length;
      tokens.push({
        line,
        startChar,
        length: m[0].length,
        tokenType: TYPE_IDX.variable
      });
    }
  }
  for (const call of findNodesByType(rootNode, NODE_TYPES.macro_call_statement)) {
    const nameNode = call.childForFieldName("name");
    if (!nameNode) continue;
    const bare = nameNode.text.trim().replace(/^%+/, "").toLowerCase();
    if (userMacros.has(bare)) {
      tokens.push({
        line: nameNode.startPosition.row,
        startChar: nameNode.startPosition.column,
        length: nameNode.endPosition.column - nameNode.startPosition.column,
        tokenType: TYPE_IDX.macro
      });
    }
  }
  for (const fc of [
    ...findNodesByType(rootNode, NODE_TYPES.function_call),
    ...findNodesByType(rootNode, NODE_TYPES.call_statement)
  ]) {
    const nameNode = fc.childForFieldName("name");
    if (!nameNode) continue;
    if (userFcmp.has(nameNode.text.toLowerCase())) {
      tokens.push({
        line: nameNode.startPosition.row,
        startChar: nameNode.startPosition.column,
        length: nameNode.endPosition.column - nameNode.startPosition.column,
        tokenType: TYPE_IDX.function
      });
    }
  }
  for (const fmt of findNodesByType(rootNode, NODE_TYPES.format_specifier)) {
    const stem = fmt.text.trim().toLowerCase().replace(/\d*(?:\.\d*)?\.?$/, "");
    if (userFormats.has(stem)) {
      tokens.push({
        line: fmt.startPosition.row,
        startChar: fmt.startPosition.column,
        length: fmt.endPosition.column - fmt.startPosition.column,
        tokenType: TYPE_IDX.type
      });
    }
  }
  for (const dn of findNodesByType(rootNode, NODE_TYPES.data_name)) {
    const lib = dn.childForFieldName("library");
    const ds = dn.childForFieldName("dataset");
    if (lib && (userLibs.has(lib.text.toLowerCase()) || /^(?:work|sashelp|sasuser)$/i.test(lib.text))) {
      tokens.push({
        line: lib.startPosition.row,
        startChar: lib.startPosition.column,
        length: lib.endPosition.column - lib.startPosition.column,
        tokenType: TYPE_IDX.namespace
      });
    }
    if (ds && ds.startPosition.row === ds.endPosition.row) {
      tokens.push({
        line: ds.startPosition.row,
        startChar: ds.startPosition.column,
        length: ds.endPosition.column - ds.startPosition.column,
        tokenType: TYPE_IDX.class
      });
    }
  }
  tokens.sort(
    (a, b) => a.line - b.line || a.startChar - b.startChar || a.tokenType - b.tokenType
  );
  const builder = new import_node5.SemanticTokensBuilder();
  let lastLine = -1;
  let lastEnd = -1;
  for (const t of tokens) {
    if (t.length <= 0) continue;
    if (t.line === lastLine && t.startChar < lastEnd) continue;
    builder.push(t.line, t.startChar, t.length, t.tokenType, 0);
    lastLine = t.line;
    lastEnd = t.startChar + t.length;
  }
  return builder.build();
}
function handleSemanticTokensFull(params, documents2, parser3, symbolIndex3) {
  const doc = documents2.get(params.textDocument.uri);
  if (!doc) return { data: [] };
  const tree = parser3.parse(doc.getText());
  if (!tree) return { data: [] };
  return computeSemanticTokens(tree.rootNode, symbolIndex3);
}

// src/custom-macros.ts
var CustomMacroRegistry = class {
  macros = /* @__PURE__ */ new Map();
  set(payload) {
    this.macros.clear();
    const rawList = Array.isArray(payload) ? payload : payload && typeof payload === "object" && Array.isArray(payload.macros) ? payload.macros : [];
    for (const item of rawList) {
      if (!item || typeof item !== "object") continue;
      const obj = item;
      const rawName = typeof obj.name === "string" ? obj.name.trim().replace(/^%+/, "") : "";
      if (!rawName) continue;
      const description = typeof obj.description === "string" ? obj.description : void 0;
      const rawParams = Array.isArray(obj.parameters) ? obj.parameters : Array.isArray(obj.params) ? obj.params : [];
      const parameters = [];
      for (const p of rawParams) {
        if (typeof p === "string") {
          const clean = p.trim();
          if (clean) parameters.push({ name: clean });
        } else if (p && typeof p === "object") {
          const pObj = p;
          const pName = typeof pObj.name === "string" ? pObj.name.trim() : "";
          if (!pName) continue;
          parameters.push({
            name: pName,
            ...typeof pObj.defaultValue === "string" ? { defaultValue: pObj.defaultValue } : {},
            ...typeof pObj.description === "string" ? { description: pObj.description } : {}
          });
        }
      }
      this.macros.set(rawName.toUpperCase(), {
        name: rawName,
        ...description ? { description } : {},
        ...parameters.length > 0 ? { parameters } : {}
      });
    }
  }
  get(name) {
    return this.macros.get(name.replace(/^%+/, "").toUpperCase());
  }
  list() {
    return Array.from(this.macros.values());
  }
  clear() {
    this.macros.clear();
  }
};
var customMacroRegistry = new CustomMacroRegistry();

// src/completion.ts
var import_node6 = __toESM(require_node3(), 1);

// src/doc-renderer.ts
function buildSupportSiteUrl(info, targetFile, targetFragment) {
  if (!info?.docsetId || !info?.docsetVersion) return void 0;
  const file = targetFile || info.docsetTargetFile;
  if (!file) return void 0;
  let url = `https://documentation.sas.com/?docsetId=${encodeURIComponent(info.docsetId)}&docsetVersion=${encodeURIComponent(info.docsetVersion)}&docsetTarget=${encodeURIComponent(file)}`;
  if (targetFragment) {
    url += `#${encodeURIComponent(targetFragment)}`;
  }
  return url;
}
var HTML_NAMED_ENTITIES = {
  lt: "<",
  gt: ">",
  amp: "&",
  quot: '"',
  apos: "'",
  nbsp: " "
};
function decodeHtmlEntities(text) {
  return text.replace(
    /&(lt|gt|amp|quot|apos|nbsp|#(\d+)|#x([0-9a-fA-F]+));/gi,
    (match, body, dec, hex) => {
      if (dec !== void 0) {
        const cp = Number(dec);
        return Number.isInteger(cp) && cp >= 0 && cp <= 1114111 ? String.fromCodePoint(cp) : match;
      }
      if (hex !== void 0) {
        const cp = Number.parseInt(hex, 16);
        return Number.isInteger(cp) && cp >= 0 && cp <= 1114111 ? String.fromCodePoint(cp) : match;
      }
      return HTML_NAMED_ENTITIES[body.toLowerCase()] ?? match;
    }
  );
}
function cleanDocText(raw) {
  return decodeHtmlEntities(raw).replace(/\r\n?/g, "\n").replace(/<br\s*\/?>/gi, "\n").replace(/<(?:i|em)>([\s\S]*?)<\/(?:i|em)>/gi, "*$1*").replace(/<(?:b|strong)>([\s\S]*?)<\/(?:b|strong)>/gi, "**$1**").replace(/<sub>([\s\S]*?)<\/sub>/gi, "$1").replace(/<sup>([\s\S]*?)<\/sup>/gi, "^$1").replace(/<\/?(?:i|b|em|strong|sub|sup|code)\s*>/gi, "").trim();
}
function cleanSyntaxHelp(raw) {
  let s = decodeHtmlEntities(raw).replace(/\r\n?/g, "\n").replace(/<br\s*\/?>/gi, "\n").replace(/<\/?(?:i|b|em|strong|sub|sup|code)\s*>/gi, "");
  s = s.replace(/([a-zA-Z0-9)])\*\*([a-zA-Z(])/g, "$1* *$2");
  s = s.replace(/([,;>])\*\*([a-zA-Z(<])/g, "$1* *$2");
  for (let i = 0; i < 2; i++) {
    s = s.replace(/\*([^\s*](?:[^*\r\n]*?[^\s*])?)\*/g, "$1");
  }
  s = s.replace(/\*\*([a-zA-Z0-9_-]+)/g, "$1");
  return s.trim();
}
function formatFunctionDoc(entry) {
  const params = entry.params.map((p) => `${decodeHtmlEntities(p.name)}: ${p.type}${p.required ? "" : " (optional)"}`).join("\n");
  return `${cleanDocText(entry.description)}

Parameters:
${params}

Returns: ${entry.returnType}`;
}
function toMarkup(markdown) {
  return { kind: "markdown", value: markdown };
}
function renderFunctionHover(entry, pub, kindLabel = "function") {
  const lines = [];
  lines.push(`### ${decodeHtmlEntities(entry.name)} *(${kindLabel})*`);
  lines.push("");
  const rawDesc = pub?.description ?? entry.description;
  if (rawDesc) {
    lines.push(cleanDocText(rawDesc));
    lines.push("");
  }
  const syntaxHelp = pub?.syntax?.help;
  if (syntaxHelp) {
    lines.push("```");
    lines.push(cleanSyntaxHelp(syntaxHelp));
    lines.push("```");
    lines.push("");
  }
  const pubArgs = pub?.syntax?.arguments;
  if (pubArgs && pubArgs.length > 0) {
    lines.push("**Arguments:**");
    lines.push("");
    renderArgList(pubArgs, lines, 0);
    lines.push("");
  } else if (entry.params.length > 0) {
    lines.push("**Parameters:**");
    lines.push("");
    for (const p of entry.params) {
      const opt = p.required ? "" : " _(optional)_";
      lines.push(`- \`${decodeHtmlEntities(p.name)}\` (${p.type})${opt}`);
    }
    lines.push("");
  }
  if (entry.returnType && entry.returnType !== "any") {
    lines.push(`**Returns:** ${entry.returnType}`);
  }
  const docUrl = buildSupportSiteUrl(pub?.supportSiteInformation);
  if (docUrl) {
    lines.push("");
    lines.push(`[SAS Documentation](${docUrl})`);
  }
  return lines.join("\n").trim();
}
function renderProcHover(entry, pub) {
  const lines = [];
  lines.push(`### PROC ${decodeHtmlEntities(entry.name)} *(procedure)*`);
  lines.push("");
  const procHeader = pub?.statements?.find((s) => /PROC\b/i.test(s.name ?? ""));
  const purpose = procHeader?.description ?? entry.description;
  if (purpose) {
    lines.push(cleanDocText(purpose));
    lines.push("");
  }
  if (procHeader?.help) {
    lines.push("```");
    lines.push(cleanSyntaxHelp(procHeader.help));
    lines.push("```");
    lines.push("");
  }
  const stmts = pub?.statements ?? [];
  if (stmts.length > 0) {
    const named = stmts.filter((s) => s.name && !/^PROC\b/i.test(s.name));
    if (named.length > 0) {
      lines.push(
        "**Statements:** " + named.slice(0, 12).map((s) => `\`${decodeHtmlEntities(s.name)}\``).join(", ") + (named.length > 12 ? `, \u2026 (+${named.length - 12})` : "")
      );
      lines.push("");
    }
  } else if (entry.statements.length > 0) {
    lines.push(
      "**Statements:** " + entry.statements.map((s) => `\`${decodeHtmlEntities(s)}\``).join(", ")
    );
    lines.push("");
  }
  const docUrl = buildSupportSiteUrl(pub?.supportSiteInformation, procHeader?.supportSiteTargetFile);
  if (docUrl) {
    lines.push(`[SAS Documentation](${docUrl})`);
  }
  return lines.join("\n").trim();
}
function renderStatementHover(stmt, procSupportSite) {
  const lines = [];
  lines.push(`### ${decodeHtmlEntities(stmt.name ?? "statement")} *(statement)*`);
  lines.push("");
  if (stmt.description) {
    lines.push(cleanDocText(stmt.description));
    lines.push("");
  }
  if (stmt.help) {
    lines.push("```");
    lines.push(cleanSyntaxHelp(stmt.help));
    lines.push("```");
    lines.push("");
  }
  if (stmt.arguments && stmt.arguments.length > 0) {
    lines.push("**Arguments:**");
    lines.push("");
    renderArgList(stmt.arguments, lines, 0);
    lines.push("");
  }
  const docUrl = buildSupportSiteUrl(
    stmt.supportSiteInformation ?? procSupportSite,
    stmt.supportSiteTargetFile
  );
  if (docUrl) {
    lines.push(`[SAS Documentation](${docUrl})`);
  }
  return lines.join("\n").trim();
}
function renderOptionHover(name, help, kindLabel, docUrl) {
  const lines = [];
  lines.push(`### ${decodeHtmlEntities(name)} *(${kindLabel})*`);
  lines.push("");
  if (help) {
    lines.push(cleanDocText(help));
    lines.push("");
  }
  if (docUrl) {
    lines.push(`[SAS Documentation](${docUrl})`);
  }
  return lines.join("\n").trim();
}
function renderFormatHover(rawName, baseName, help, kindLabel) {
  const lines = [];
  lines.push(`### ${rawName} *(${kindLabel} \`${baseName}\`)*`);
  lines.push("");
  if (help) {
    lines.push(cleanDocText(help));
    lines.push("");
  }
  return lines.join("\n").trim();
}
function renderUserSymbolHover(title, subtitle, detailLines) {
  const lines = [];
  lines.push(`### ${title} *(${subtitle})*`);
  lines.push("");
  for (const d of detailLines) {
    if (d) {
      lines.push(d);
      lines.push("");
    }
  }
  return lines.join("\n").trim();
}
function renderArgList(args, lines, depth) {
  const indent = "  ".repeat(depth);
  for (const arg of args) {
    const opt = arg.optional === false ? "" : " _(optional)_";
    const name = decodeHtmlEntities(arg.name ?? "argument");
    const desc = arg.description ? cleanDocText(arg.description).replace(/\r?\n/g, `
${indent}  `) : "";
    lines.push(`${indent}- \`${name}\`${opt}${desc ? ` \u2014 ${desc}` : ""}`);
    if (arg.arguments && arg.arguments.length > 0) {
      renderArgList(arg.arguments, lines, depth + 1);
    }
  }
}

// src/analysis/local-symbols.ts
function truncatePreview(raw, maxLen) {
  const collapsed = raw.replace(/\s+/g, " ").trim();
  if (collapsed.length <= maxLen) return collapsed;
  return `${collapsed.slice(0, maxLen - 3)}...`;
}
function stripQuotes3(raw) {
  const t = raw.trim();
  if (t.length >= 2 && (t.startsWith("'") && t.endsWith("'") || t.startsWith('"') && t.endsWith('"'))) {
    const q = t[0];
    return t.slice(1, -1).replace(new RegExp(q + q, "g"), q);
  }
  return t;
}
function extractCallArgs3(callNode) {
  const args = [];
  let inParens = false;
  let current = [];
  for (const child of callNode.children) {
    if (child.type === "(") {
      inParens = true;
      continue;
    }
    if (child.type === ")") {
      if (current.length > 0 || args.length > 0) args.push(current);
      break;
    }
    if (!inParens) continue;
    if (child.type === ",") {
      args.push(current);
      current = [];
    } else {
      current.push(child);
    }
  }
  return args;
}
function matchesVarRange(rangeText, targetLower) {
  const parts = rangeText.split("-").map((s) => s.trim());
  if (parts.length !== 2) return false;
  if (parts[0].toLowerCase() === targetLower || parts[1].toLowerCase() === targetLower) {
    return true;
  }
  const m1 = /^([a-zA-Z_]+?)(\d+)$/.exec(parts[0]);
  const m2 = /^([a-zA-Z_]+?)(\d+)$/.exec(parts[1]);
  const mt = /^([a-zA-Z_]+?)(\d+)$/.exec(targetLower);
  if (!m1 || !m2 || !mt) return false;
  if (m1[1].toLowerCase() !== m2[1].toLowerCase() || m1[1].toLowerCase() !== mt[1].toLowerCase()) {
    return false;
  }
  const n1 = Number(m1[2]);
  const n2 = Number(m2[2]);
  const nt = Number(mt[2]);
  const lo = Math.min(n1, n2);
  const hi = Math.max(n1, n2);
  return nt >= lo && nt <= hi;
}
function collectLetValue(letStmt) {
  let seenEq = false;
  const parts = [];
  for (const child of letStmt.children) {
    if (child.type === "=") {
      seenEq = true;
      continue;
    }
    if (!seenEq || child.type === ";") continue;
    parts.push(child.text);
  }
  const joined = truncatePreview(parts.join(" "), 80);
  return joined.length > 0 ? joined : void 0;
}
function collectEnclosingMacros(node) {
  const macros = [];
  let cur = node;
  while (cur) {
    if (cur.type === NODE_TYPES.macro_definition) {
      macros.push(cur);
    }
    cur = cur.parent;
  }
  return macros;
}
function scanSingleScopeForVar(scopeRoot, targetLower, macroName) {
  let paramHit = null;
  let localDeclLine;
  let localDeclName;
  let letHit = null;
  let doHit = null;
  let sqlHit = null;
  let symputHit = null;
  let globalHit = null;
  const isMacroScope = macroName !== null;
  const localScopeLabel = isMacroScope ? `local to \`%${macroName}\`` : "global";
  if (isMacroScope) {
    const paramsNode = scopeRoot.childForFieldName("params");
    if (paramsNode) {
      for (const child of paramsNode.children) {
        if (child.type !== NODE_TYPES.macro_parameter) continue;
        const nameNode = child.childForFieldName("name");
        if (nameNode && nameNode.text.toLowerCase() === targetLower) {
          const defNode = child.childForFieldName("default");
          const defaultVal = defNode ? truncatePreview(defNode.text, 80) : void 0;
          paramHit = {
            name: nameNode.text,
            kind: "parameter",
            scopeLabel: `macro \`%${macroName}\``,
            declaredVia: "%macro parameter",
            line: nameNode.startPosition.row,
            ...defaultVal ? { defaultValue: defaultVal } : {}
          };
          break;
        }
      }
    }
  }
  walkExcludingNestedMacros(scopeRoot, (node) => {
    if (node.type === NODE_TYPES.macro_local_statement) {
      for (const child of node.children) {
        if (child.type === NODE_TYPES.identifier && child.text.toLowerCase() === targetLower) {
          if (localDeclLine === void 0) {
            localDeclLine = child.startPosition.row;
            localDeclName = child.text;
          }
        }
      }
      return;
    }
    if (node.type === NODE_TYPES.macro_let_statement) {
      const nameNode = node.childForFieldName("name");
      if (nameNode && nameNode.text.toLowerCase() === targetLower) {
        const value = collectLetValue(node);
        letHit = {
          name: nameNode.text,
          kind: "variable",
          scopeLabel: localScopeLabel,
          declaredVia: "%let",
          line: nameNode.startPosition.row,
          ...value !== void 0 ? { value } : {}
        };
      }
      return;
    }
    if (node.type === NODE_TYPES.macro_do_block) {
      const children = node.children;
      if (children.length >= 3 && children[0].text.toLowerCase() === "%do" && children[1].type === NODE_TYPES.identifier && children[2].type === "=" && children[1].text.toLowerCase() === targetLower && !doHit) {
        doHit = {
          name: children[1].text,
          kind: "variable",
          scopeLabel: localScopeLabel,
          declaredVia: "%do",
          line: children[1].startPosition.row
        };
      }
      return;
    }
    if (node.type === NODE_TYPES.sql_into_clause) {
      for (let i = 0; i < node.children.length - 1; i++) {
        if (node.children[i].type === ":" && node.children[i + 1].type === NODE_TYPES.identifier && node.children[i + 1].text.toLowerCase() === targetLower) {
          sqlHit = {
            name: node.children[i + 1].text,
            kind: "variable",
            scopeLabel: localScopeLabel,
            declaredVia: "PROC SQL INTO",
            line: node.children[i + 1].startPosition.row
          };
          break;
        }
      }
      return;
    }
    if (node.type === NODE_TYPES.call_statement) {
      const nameNode = node.childForFieldName("name") ?? node.children.find((c) => c.type === NODE_TYPES.identifier);
      const routine = (nameNode?.text ?? "").toLowerCase();
      if (routine !== "symput" && routine !== "symputx") return;
      const args = extractCallArgs3(node);
      const firstArg = args[0];
      if (!firstArg || firstArg.length !== 1 || firstArg[0].type !== NODE_TYPES.quoted_string) return;
      const rawVar = stripQuotes3(firstArg[0].text).trim();
      if (rawVar.toLowerCase() !== targetLower) return;
      const thirdArg = args[2];
      const explicitGlobal = thirdArg?.length === 1 && thirdArg[0].type === NODE_TYPES.quoted_string && /^g$/i.test(stripQuotes3(thirdArg[0].text).trim());
      symputHit = {
        name: rawVar,
        kind: "variable",
        scopeLabel: explicitGlobal ? "global" : localScopeLabel,
        declaredVia: "CALL SYMPUT/SYMPUTX",
        line: firstArg[0].startPosition.row
      };
      return;
    }
    if (node.type === NODE_TYPES.macro_global_statement) {
      for (const child of node.children) {
        if (child.type === NODE_TYPES.identifier && child.text.toLowerCase() === targetLower) {
          if (!globalHit) {
            globalHit = {
              name: child.text,
              kind: "variable",
              scopeLabel: "global",
              declaredVia: "%global",
              line: child.startPosition.row
            };
          }
        }
      }
    }
  });
  if (paramHit) {
    const base = paramHit;
    const assignedValue = letHit ? letHit.value : void 0;
    return assignedValue !== void 0 ? { ...base, value: assignedValue } : base;
  }
  if (letHit) {
    const found = letHit;
    if (globalHit && localDeclLine === void 0 && isMacroScope) {
      return { ...found, scopeLabel: "global" };
    }
    return found;
  }
  if (localDeclLine !== void 0) {
    return {
      name: localDeclName ?? targetLower,
      kind: "variable",
      scopeLabel: localScopeLabel,
      declaredVia: "%local",
      line: localDeclLine
    };
  }
  if (doHit) return doHit;
  if (sqlHit) return sqlHit;
  if (symputHit) return symputHit;
  if (globalHit) return globalHit;
  return null;
}
function resolveMacroVarInScope(rootNode, cursorNode, varName) {
  const targetLower = varName.toLowerCase();
  const enclosingMacros = collectEnclosingMacros(cursorNode);
  for (const mac of enclosingMacros) {
    const macroName = mac.childForFieldName("name")?.text ?? "macro";
    const hit = scanSingleScopeForVar(mac, targetLower, macroName);
    if (hit) return hit;
  }
  const topHit = scanSingleScopeForVar(rootNode, targetLower, null);
  if (topHit) return topHit;
  const globalStack = [rootNode];
  while (globalStack.length > 0) {
    const cur = globalStack.pop();
    if (cur.type === NODE_TYPES.macro_global_statement) {
      for (const child of cur.children) {
        if (child.type === NODE_TYPES.identifier && child.text.toLowerCase() === targetLower) {
          return {
            name: child.text,
            kind: "variable",
            scopeLabel: "global",
            declaredVia: "%global",
            line: child.startPosition.row
          };
        }
      }
    }
    for (let i = cur.children.length - 1; i >= 0; i--) {
      globalStack.push(cur.children[i]);
    }
  }
  return null;
}
function findEnclosingStepNode(cursorNode) {
  let cur = cursorNode;
  while (cur) {
    if (cur.type === NODE_TYPES.data_step || cur.type === NODE_TYPES.fcmp_function_block || cur.type === NODE_TYPES.fcmp_subroutine_block) {
      return cur;
    }
    cur = cur.parent;
  }
  return null;
}
function formatStepLabel(stepNode) {
  if (stepNode.type === NODE_TYPES.data_step) {
    const dsName = stepNode.childForFieldName("name")?.text?.trim();
    return dsName ? `DATA ${dsName}` : "DATA step";
  }
  const fnName = stepNode.childForFieldName("name")?.text?.trim() ?? "function";
  if (stepNode.type === NODE_TYPES.fcmp_subroutine_block) {
    return `FCMP subroutine ${fnName}`;
  }
  return `FCMP function ${fnName}`;
}
function recordEarliestDecl(info, line) {
  if (info.declaredLine === void 0 || line < info.declaredLine) {
    info.declaredLine = line;
  }
}
function resolveDataStepVariable(cursorNode, varName) {
  const stepNode = findEnclosingStepNode(cursorNode);
  if (!stepNode) return null;
  const targetLower = varName.toLowerCase();
  const info = {
    name: varName,
    stepLabel: formatStepLabel(stepNode)
  };
  let foundAny = false;
  if (stepNode.type === NODE_TYPES.fcmp_function_block || stepNode.type === NODE_TYPES.fcmp_subroutine_block) {
    let inParens = false;
    for (const child of stepNode.children) {
      if (child.type === "(") {
        inParens = true;
        continue;
      }
      if (child.type === ")") break;
      if (inParens && child.type === NODE_TYPES.identifier && child.text.toLowerCase() === targetLower) {
        info.name = child.text;
        info.isFcmpParam = true;
        recordEarliestDecl(info, child.startPosition.row);
        foundAny = true;
        break;
      }
    }
  }
  function walkStep(node) {
    if (node !== stepNode) {
      if (node.type === NODE_TYPES.macro_definition || node.type === NODE_TYPES.proc_step || node.type === NODE_TYPES.data_step) {
        return;
      }
    }
    switch (node.type) {
      case NODE_TYPES.length_statement: {
        const pending = [];
        const children = node.children;
        for (let i = 0; i < children.length; i++) {
          const ch = children[i];
          if (ch.type === NODE_TYPES.identifier) {
            pending.push(ch);
          } else if (ch.type === "$" && children[i + 1]?.type === NODE_TYPES.number) {
            const lenStr = `$${children[i + 1].text}`;
            for (const p of pending) {
              if (p.text.toLowerCase() === targetLower) {
                info.name = p.text;
                info.varType = "Character";
                info.length = lenStr;
                recordEarliestDecl(info, p.startPosition.row);
                foundAny = true;
              }
            }
            pending.length = 0;
            i++;
          } else if (ch.type === NODE_TYPES.number) {
            for (const p of pending) {
              if (p.text.toLowerCase() === targetLower) {
                info.name = p.text;
                info.varType = "Numeric";
                info.length = ch.text;
                recordEarliestDecl(info, p.startPosition.row);
                foundAny = true;
              }
            }
            pending.length = 0;
          } else if (ch.type === NODE_TYPES.format_specifier) {
            const isChar = ch.text.trim().startsWith("$");
            for (const p of pending) {
              if (p.text.toLowerCase() === targetLower) {
                info.name = p.text;
                info.varType = isChar ? "Character" : "Numeric";
                info.length = ch.text.trim();
                recordEarliestDecl(info, p.startPosition.row);
                foundAny = true;
              }
            }
            pending.length = 0;
          }
        }
        return;
      }
      case NODE_TYPES.format_statement:
      case NODE_TYPES.informat_statement: {
        const isInformat = node.type === NODE_TYPES.informat_statement;
        const pending = [];
        for (const ch of node.children) {
          if (ch.type === NODE_TYPES.identifier || ch.type === NODE_TYPES.var_range) {
            pending.push(ch);
          } else if (ch.type === NODE_TYPES.format_specifier || ch.type === NODE_TYPES.number && ch.text.includes(".")) {
            const spec = ch.text.trim();
            for (const p of pending) {
              const hit = p.type === NODE_TYPES.var_range ? matchesVarRange(p.text, targetLower) : p.text.toLowerCase() === targetLower;
              if (hit) {
                if (p.type === NODE_TYPES.identifier) info.name = p.text;
                if (isInformat) {
                  info.informat = spec;
                } else {
                  info.format = spec;
                }
                if (!info.varType) {
                  info.varType = spec.startsWith("$") ? "Character" : "Numeric";
                }
                recordEarliestDecl(info, p.startPosition.row);
                foundAny = true;
              }
            }
            pending.length = 0;
          }
        }
        return;
      }
      case NODE_TYPES.label_statement: {
        const children = node.children;
        for (let i = 0; i < children.length - 2; i++) {
          if (children[i].type === NODE_TYPES.identifier && children[i + 1].type === "=" && children[i + 2].type === NODE_TYPES.quoted_string && children[i].text.toLowerCase() === targetLower) {
            info.name = children[i].text;
            info.label = children[i + 2].text;
            recordEarliestDecl(info, children[i].startPosition.row);
            foundAny = true;
          }
        }
        return;
      }
      case NODE_TYPES.attrib_statement: {
        let pendingVars = [];
        let inAttrs = false;
        const children = node.children;
        const applyAttr = (attrKind, attrVal, isChar) => {
          for (const v of pendingVars) {
            if (v.text.toLowerCase() !== targetLower) continue;
            info.name = v.text;
            recordEarliestDecl(info, v.startPosition.row);
            foundAny = true;
            if (attrKind === "length") {
              info.length = attrVal;
              info.varType = isChar || attrVal.startsWith("$") ? "Character" : "Numeric";
            } else if (attrKind === "format") {
              info.format = attrVal;
              if (!info.varType) info.varType = attrVal.startsWith("$") ? "Character" : "Numeric";
            } else if (attrKind === "informat") {
              info.informat = attrVal;
              if (!info.varType) info.varType = attrVal.startsWith("$") ? "Character" : "Numeric";
            } else if (attrKind === "label") {
              info.label = attrVal;
            }
          }
        };
        for (let i = 1; i < children.length; i++) {
          const ch = children[i];
          if (ch.type === ";") break;
          const lower = ch.text.toLowerCase();
          if (!ch.isNamed && (lower === "length" || lower === "format" || lower === "informat" || lower === "label" || lower === "transcode") && children[i + 1]?.type === "=") {
            inAttrs = true;
            if (lower === "length") {
              if (children[i + 2]?.type === "$" && children[i + 3]?.type === NODE_TYPES.number) {
                applyAttr("length", `$${children[i + 3].text}`, true);
                i += 3;
              } else if (children[i + 2]) {
                applyAttr("length", children[i + 2].text);
                i += 2;
              }
            } else if (lower === "format" || lower === "informat" || lower === "label") {
              if (children[i + 2]) {
                applyAttr(lower, children[i + 2].text);
                i += 2;
              }
            } else {
              i += 2;
            }
            continue;
          }
          if (ch.type === NODE_TYPES.identifier) {
            if (inAttrs) {
              pendingVars = [ch];
              inAttrs = false;
            } else {
              pendingVars.push(ch);
            }
          }
        }
        return;
      }
      case NODE_TYPES.retain_statement: {
        const children = node.children;
        for (let i = 1; i < children.length; i++) {
          const ch = children[i];
          const hit = ch.type === NODE_TYPES.var_range ? matchesVarRange(ch.text, targetLower) : ch.type === NODE_TYPES.identifier && ch.text.toLowerCase() === targetLower;
          if (hit) {
            if (ch.type === NODE_TYPES.identifier) info.name = ch.text;
            info.retained = true;
            const next = children[i + 1];
            if (next && (next.type === NODE_TYPES.expression || next.type === NODE_TYPES.number || next.type === NODE_TYPES.quoted_string)) {
              info.retainInitial = truncatePreview(next.text, 40);
            }
            recordEarliestDecl(info, ch.startPosition.row);
            foundAny = true;
          }
        }
        return;
      }
      case NODE_TYPES.array_statement: {
        const firstId = node.children.find((c) => c.type === NODE_TYPES.identifier);
        if (firstId && firstId.text.toLowerCase() === targetLower) {
          info.name = firstId.text;
          info.isArray = true;
          info.arrayDecl = truncatePreview(node.text, 80);
          recordEarliestDecl(info, firstId.startPosition.row);
          foundAny = true;
        }
        return;
      }
      case NODE_TYPES.assignment_statement: {
        const targetNode = node.childForFieldName("target") ?? node.children.find((c) => c.type === NODE_TYPES.identifier);
        if (targetNode) {
          const idNode = targetNode.type === NODE_TYPES.identifier ? targetNode : targetNode.children.find((c) => c.type === NODE_TYPES.identifier);
          if (idNode && idNode.text.toLowerCase() === targetLower) {
            info.name = idNode.text;
            if (info.assignedLine === void 0 || node.startPosition.row < info.assignedLine) {
              info.assignedLine = node.startPosition.row;
              const valNode = node.childForFieldName("value");
              if (valNode) {
                info.assignedExpr = truncatePreview(valNode.text, 60);
              }
            }
            foundAny = true;
          }
        }
        break;
      }
      case NODE_TYPES.do_block: {
        const children = node.children;
        if (children.length >= 3 && !children[0].isNamed && children[0].text.toLowerCase() === "do" && children[1].type === NODE_TYPES.identifier && children[2].type === "=" && children[1].text.toLowerCase() === targetLower) {
          info.name = children[1].text;
          if (!info.varType) info.varType = "Numeric";
          if (info.assignedLine === void 0 || children[1].startPosition.row < info.assignedLine) {
            info.assignedLine = children[1].startPosition.row;
          }
          foundAny = true;
        }
        break;
      }
    }
    for (const child of node.children) {
      walkStep(child);
    }
  }
  walkStep(stepNode);
  return foundAny ? info : null;
}
function collectDataStepVariables(stepNode) {
  const seen = /* @__PURE__ */ new Map();
  const add = (raw) => {
    const clean = raw.trim();
    if (!clean || !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(clean)) return;
    const low = clean.toLowerCase();
    if (!seen.has(low)) seen.set(low, clean);
  };
  function walk(node) {
    switch (node.type) {
      case NODE_TYPES.length_statement:
      case NODE_TYPES.retain_statement:
      case NODE_TYPES.keep_statement:
      case NODE_TYPES.drop_statement:
      case "input_statement": {
        for (const ch of node.children) {
          if (ch.type === NODE_TYPES.identifier) add(ch.text);
        }
        return;
      }
      case NODE_TYPES.attrib_statement: {
        for (let i = 0; i < node.children.length; i++) {
          const ch = node.children[i];
          if (ch.type === NODE_TYPES.identifier && node.children[i + 1]?.type !== "=") {
            const prev = node.children[i - 1];
            if (prev?.type !== "=") add(ch.text);
          }
        }
        return;
      }
      case NODE_TYPES.array_statement: {
        const firstId = node.children.find((c) => c.type === NODE_TYPES.identifier);
        if (firstId) add(firstId.text);
        return;
      }
      case NODE_TYPES.assignment_statement:
      case "sum_statement": {
        const target = node.childForFieldName("target") ?? node.children.find((c) => c.type === NODE_TYPES.identifier);
        if (target?.type === NODE_TYPES.identifier) add(target.text);
        break;
      }
      case NODE_TYPES.do_block: {
        if (node.children.length >= 3 && !node.children[0].isNamed && node.children[0].text.toLowerCase() === "do" && node.children[1].type === NODE_TYPES.identifier && node.children[2].type === "=") {
          add(node.children[1].text);
        }
        break;
      }
    }
    for (const child of node.children) {
      walk(child);
    }
  }
  walk(stepNode);
  return Array.from(seen.values());
}

// src/completion.ts
function withTier(item, tier) {
  if (!item.sortText) {
    item.sortText = `${tier}_${item.label.toUpperCase()}`;
  }
  return item;
}
var MACRO_DIRECTIVE_COMPLETIONS = [
  "macro",
  "mend",
  "let",
  "local",
  "global",
  "put",
  "do",
  "end",
  "to",
  "by",
  "while",
  "until",
  "if",
  "then",
  "else",
  "goto",
  "return",
  "abort",
  "symdel",
  "include"
];
function handleCompletion(params, symbolIndex3, documents2, parser3) {
  const triggerKind = params.context?.triggerKind;
  const triggerChar = params.context?.triggerCharacter;
  if (triggerKind === import_node6.CompletionTriggerKind.TriggerCharacter && triggerChar === "(") {
    return null;
  }
  if (triggerKind === import_node6.CompletionTriggerKind.TriggerCharacter && triggerChar === "&") {
    return getMacroVariableCompletions(symbolIndex3);
  }
  if (triggerKind === import_node6.CompletionTriggerKind.TriggerCharacter && triggerChar === "%") {
    return getMacroCompletions(symbolIndex3);
  }
  if (triggerKind === import_node6.CompletionTriggerKind.TriggerCharacter && triggerChar === ".") {
    const doc2 = documents2.get(params.textDocument.uri);
    if (!doc2) return null;
    const linePrefix = getLineText(doc2, params.position).slice(0, params.position.character);
    if (/\bods\s+tagsets\.$/i.test(linePrefix)) {
      return getOdsTagsetCompletions();
    }
    const hashItems = getHashMethodCompletions(doc2, params.position);
    if (hashItems) return hashItems;
    return getDatasetCompletions(doc2, params.position, symbolIndex3);
  }
  const doc = documents2.get(params.textDocument.uri);
  if (doc) {
    const linePrefix = getLineText(doc, params.position).slice(0, params.position.character);
    if (/(?:^|;)\s*proc\s+[a-zA-Z0-9_]*$/i.test(linePrefix)) {
      return getProcNameCompletions();
    }
    if (/\b(?:call|%syscall)\s+[a-zA-Z0-9_]*$/i.test(linePrefix)) {
      const ctx = computeZoneAndProc(documents2, params, parser3);
      return getCallRoutineCompletions(ctx.procName?.toUpperCase() === "IML");
    }
    if (/^\s*ods\s+[a-zA-Z0-9_]*$/i.test(linePrefix)) {
      return getOdsDestinationCompletions();
    }
  }
  const {
    zone,
    procName,
    stmtInfo,
    isMacroDefOptions,
    formatContext,
    odsDest,
    styleContext,
    isDataSetOptionContext,
    localDataVars
  } = computeZoneAndProc(documents2, params, parser3);
  return getDefaultCompletions(
    zone,
    procName,
    stmtInfo,
    isMacroDefOptions,
    formatContext,
    odsDest,
    styleContext,
    isDataSetOptionContext,
    doc,
    params.position,
    symbolIndex3,
    localDataVars
  );
}
function getProcNameCompletions() {
  const items = [];
  const seen = /* @__PURE__ */ new Set();
  const data = loadCatalogData();
  for (const [name, entry] of Object.entries(PROC_CATALOG)) {
    const upper = name.toUpperCase();
    if (seen.has(upper)) continue;
    seen.add(upper);
    items.push(
      withTier(
        {
          label: name,
          kind: import_node6.CompletionItemKind.Class,
          detail: entry.description ? cleanDocText(entry.description).split(/\r?\n/)[0] : void 0,
          data: { type: "proc", name }
        },
        0
      )
    );
  }
  for (const [name, doc] of data.pubsdataProcedures.entries()) {
    if (seen.has(name)) continue;
    seen.add(name);
    const desc = doc.statements?.[0]?.description;
    items.push(
      withTier(
        {
          label: name,
          kind: import_node6.CompletionItemKind.Class,
          detail: desc ? cleanDocText(desc).split(/\r?\n/)[0] : void 0,
          data: { type: "proc", name }
        },
        0
      )
    );
  }
  return items;
}
function computeZoneAndProc(documents2, params, parser3) {
  const doc = documents2.get(params.textDocument.uri);
  if (!doc) return { zone: "global" };
  const text = doc.getText();
  const tree = parser3.parse(text);
  if (!tree) return { zone: "global" };
  const ancestors = getAncestorsForCompletion(
    tree.rootNode,
    params.position.line,
    params.position.character,
    text
  );
  const zone = classifyZone(ancestors);
  const enclosingStep = ancestors.find(
    (n) => n.type === NODE_TYPES.data_step || n.type === NODE_TYPES.fcmp_function_block || n.type === NODE_TYPES.fcmp_subroutine_block
  );
  const localDataVars = enclosingStep ? collectDataStepVariables(enclosingStep) : [];
  let procName;
  if (zone === "proc") {
    if (ancestors.some((n) => n.type === NODE_TYPES.gtl_define_block)) {
      procName = "STATGRAPH";
    } else {
      const templateBlock = ancestors.find((n) => n.type === NODE_TYPES.template_define_block);
      const templateKind = templateBlock?.childForFieldName("kind")?.text?.toUpperCase();
      if (templateKind === "TAGSET") procName = "DEFINE_TAGSET";
      else if (templateKind === "EVENT") procName = "DEFINE_EVENT";
      else {
        const procStep = ancestors.find((n) => n.type === NODE_TYPES.proc_generic_step);
        procName = procStep?.childForFieldName("name")?.text;
      }
    }
  }
  const stmtInfo = enclosingStatementInfo(ancestors, text, params.position);
  let isMacroDefOptions = false;
  const macroDef = ancestors.find((n) => n.type === NODE_TYPES.macro_definition);
  if (macroDef) {
    const linePrefix2 = getLineText(doc, params.position).slice(0, params.position.character);
    const openRow = macroDef.startPosition.row;
    if (params.position.line === openRow && linePrefix2.includes("/")) {
      isMacroDefOptions = true;
    }
  }
  let formatContext = null;
  if (ancestors.some((n) => n.type === NODE_TYPES.format_statement)) {
    formatContext = "format";
  } else if (ancestors.some((n) => n.type === NODE_TYPES.informat_statement)) {
    formatContext = "informat";
  } else if (stmtInfo.stmtName === "ATTRIB" && stmtInfo.afterEquals) {
    if (stmtInfo.currentOption === "FORMAT") formatContext = "format";
    else if (stmtInfo.currentOption === "INFORMAT") formatContext = "informat";
  } else {
    const fnCall = ancestors.find((n) => n.type === NODE_TYPES.function_call);
    const fnName = fnCall?.childForFieldName("name")?.text?.toUpperCase();
    if (fnName === "PUT" || fnName === "PUTN" || fnName === "PUTC") {
      formatContext = "format";
    } else if (fnName === "INPUT" || fnName === "INPUTN" || fnName === "INPUTC") {
      formatContext = "informat";
    }
  }
  const odsStmt = ancestors.find((n) => n.type === NODE_TYPES.ods_statement);
  const odsDest = odsStmt?.childForFieldName("destination")?.text?.toUpperCase();
  let styleContext = null;
  const linePrefix = getLineText(doc, params.position).slice(0, params.position.character);
  if (/\bstyle\s*\([^)]*$/i.test(linePrefix)) {
    styleContext = "location";
  } else if (/\bstyle(?:\([^)]*\))?\s*=\s*[\[{][^\]}]*$/i.test(linePrefix)) {
    styleContext = "attribute";
  } else {
    const tmpl = ancestors.find((n) => n.type === NODE_TYPES.template_define_block);
    if (tmpl?.childForFieldName("kind")?.text?.toUpperCase() === "STYLE") {
      styleContext = linePrefix.includes("/") ? "attribute" : "element";
    }
  }
  const stmtSliceBeforeCursor = (() => {
    const lines = text.split(/\r?\n/);
    let slice = "";
    const startLine = Math.max(0, params.position.line - 10);
    for (let r = startLine; r <= params.position.line && r < lines.length; r++) {
      const line = lines[r] ?? "";
      slice += (r === params.position.line ? line.slice(0, params.position.character) : line) + "\n";
    }
    const lastSemi = slice.lastIndexOf(";");
    const afterSemi = lastSemi >= 0 ? slice.slice(lastSemi + 1) : slice;
    return afterSemi.replace(/'([^']|'')*'/g, "''").replace(/"([^"]|"")*"/g, '""');
  })();
  const isDataSetOptionContext = ancestors.some((n) => n.type === NODE_TYPES.data_set_option) || /(?:^|[\s,])(?:data|set|merge|update|modify|output|create\s+(?:table|view))\s+[a-zA-Z_&][a-zA-Z0-9_.&]*(?:\s*\([^)]*\))*\s*\([^()]*$/i.test(
    stmtSliceBeforeCursor
  ) || /(?:data|out|out2|classdata|map|anno|annotate|base|compare|dupout)\s*=\s*[a-zA-Z_&][a-zA-Z0-9_.&]*\s*\([^()]*$/i.test(
    stmtSliceBeforeCursor
  );
  return {
    zone,
    procName,
    stmtInfo,
    isMacroDefOptions,
    formatContext,
    odsDest,
    styleContext,
    isDataSetOptionContext,
    localDataVars
  };
}
function handleResolve(item) {
  const data = item.data;
  if (data?.type === "function" && data.name) {
    const entry = FUNCTION_CATALOG[data.name.toUpperCase()];
    if (entry) {
      item.detail = cleanDocText(entry.description);
      item.documentation = formatFunctionDoc(entry);
    }
  } else if (data?.type === "proc" && data.name) {
    const entry = PROC_CATALOG[data.name.toUpperCase()];
    if (entry) {
      item.detail = cleanDocText(entry.description);
    }
  } else if (data?.type === "macro_function" && data.name) {
    const catalogData = loadCatalogData();
    const key = data.name.toUpperCase();
    const pub = catalogData.pubsdataFunctions.get(key) ?? catalogData.pubsdataFunctions.get(`%${key}`);
    const help = catalogData.macroFunctions.get(key) ?? catalogData.macroFunctions.get(`%${key}`);
    if (pub?.description || help) {
      item.detail = cleanDocText(pub?.description ?? help ?? "");
      item.documentation = pub?.syntax?.help ? cleanSyntaxHelp(pub.syntax.help) : cleanDocText(help ?? "");
    }
  } else if (data?.type === "statement" && data.name) {
    const catalogData = loadCatalogData();
    const key = data.name.toUpperCase();
    const pubStmt = catalogData.pubsdataStatements.get(key);
    const flat = catalogData.dataStepStatements.get(key) ?? catalogData.globalStatements.get(key) ?? catalogData.globalProcedureStatements.get(key) ?? catalogData.macroStatements.get(key);
    if (pubStmt?.description || flat) {
      item.detail = cleanDocText(pubStmt?.description ?? flat ?? "");
      item.documentation = pubStmt?.help ? cleanSyntaxHelp(pubStmt.help) : cleanDocText(flat ?? "");
    }
  } else if (data?.type === "option" && data.name) {
    const catalogData = loadCatalogData();
    const key = data.name.replace(/=+$/, "").toUpperCase();
    let help = "";
    if (data.procName) {
      const pubProc = catalogData.pubsdataProcedures.get(data.procName.toUpperCase());
      const pubStmt = data.stmtName ? findPubsdataStatement(pubProc, data.stmtName) : void 0;
      const arg = findPubsdataArg(pubStmt?.arguments, key) ?? pubProc?.statements?.map((s) => findPubsdataArg(s.arguments, key)).find(Boolean);
      help = arg?.description ?? arg?.help ?? "";
      if (!help) {
        const sdProc = catalogData.serverDataProcedures.get(data.procName.toUpperCase());
        const sdStmt = data.stmtName ? sdProc?.get(data.stmtName.toUpperCase()) : void 0;
        help = sdStmt?.options.get(key)?.help ?? "";
        if (!help && sdProc) {
          for (const st of sdProc.values()) {
            const hit = st.options.get(key);
            if (hit?.help) {
              help = hit.help;
              break;
            }
          }
        }
      }
    }
    if (!help && data.stmtName) {
      const sdOpt = catalogData.statementOptions.get(data.stmtName.toUpperCase())?.get(key);
      if (sdOpt) help = sdOpt.help;
      if (!help) {
        const pubStmt = catalogData.pubsdataStatements.get(data.stmtName.toUpperCase());
        const arg = findPubsdataArg(pubStmt?.arguments, key);
        help = arg?.description ?? arg?.help ?? "";
      }
    }
    if (!help) {
      help = catalogData.dataStepOptions.get(`${key}=`) ?? catalogData.dataSetOptions.get(`${key}=`) ?? catalogData.dataSetOptions.get(key) ?? "";
    }
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "dataset_option" && data.name) {
    const catalogData = loadCatalogData();
    const key = data.name.replace(/=+$/, "").toUpperCase();
    const help = catalogData.dataSetOptions.get(`${key}=`) ?? catalogData.dataSetOptions.get(key) ?? "";
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "stat_keyword" && data.name) {
    const catalogData = loadCatalogData();
    const help = catalogData.statisticsKeywords.get(data.name.toUpperCase());
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "call_routine" && data.name) {
    const catalogData = loadCatalogData();
    const key = data.name.toUpperCase();
    const help = catalogData.callRoutines.get(key) ?? catalogData.pubsdataFunctions.get(key)?.description;
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "hash_method" && data.name) {
    const help = loadCatalogData().hashPackageMethods.get(data.name.toUpperCase());
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "ds2_function" && data.name) {
    const help = loadCatalogData().ds2Functions.get(data.name.toUpperCase());
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "ds2_keyword" && data.name) {
    const help = loadCatalogData().ds2Keywords.get(data.name.toUpperCase());
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "arm_macro" && data.name) {
    const data2 = loadCatalogData();
    const key = data.name.toUpperCase();
    const help = data2.armMacros.get(key) ?? data2.armMacros.get(`%${key}`);
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "autocall_macro" && data.name) {
    const help = loadCatalogData().autocallMacros.get(data.name.toUpperCase());
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "macro_def_option" && data.name) {
    const opt = loadCatalogData().macroDefOptions.get(data.name.replace(/=+$/, "").toUpperCase());
    if (opt?.help) {
      item.detail = cleanDocText(opt.help);
      item.documentation = cleanDocText(opt.help);
    }
  } else if (data?.type === "format" && data.name) {
    const help = loadCatalogData().formats.get(data.name.toUpperCase());
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "informat" && data.name) {
    const help = loadCatalogData().informats.get(data.name.toUpperCase());
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "ods_tagset" && data.name) {
    const help = loadCatalogData().odsTagsets.get(data.name.toUpperCase());
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "ods_dest" && data.name) {
    const d = loadCatalogData();
    const key = data.name.toUpperCase().startsWith("ODS ") ? data.name.toUpperCase() : `ODS ${data.name.toUpperCase()}`;
    const help = d.pubsdataStatements.get(key)?.description ?? d.serverDataProcedures.get("ODS")?.get(key)?.help ?? d.globalProcedureStatements.get(key);
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "style_attr" && data.name) {
    const opt = loadCatalogData().styleAttributes.get(data.name.replace(/=+$/, "").toUpperCase());
    if (opt?.help) {
      item.detail = cleanDocText(opt.help);
      item.documentation = cleanDocText(opt.help);
    }
  } else if (data?.type === "style_elem" && data.name) {
    const help = loadCatalogData().styleElements.get(data.name.toUpperCase());
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "style_loc" && data.name) {
    const help = loadCatalogData().styleLocations.get(data.name.toUpperCase());
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "color" && data.name) {
    const hit = loadCatalogData().sasColors.find(
      (c) => c.name.toUpperCase() === data.name.toUpperCase()
    );
    if (hit) {
      item.detail = hit.hex ? `SAS Color (${hit.hex})` : "SAS Color";
    }
  } else if (data?.type === "custom_macro" && data.name) {
    const entry = customMacroRegistry.get(data.name);
    if (entry) {
      const paramLines = (entry.parameters ?? []).map(
        (p) => `- \`${p.name}\`${p.defaultValue ? ` (default: \`${p.defaultValue}\`)` : ""}${p.description ? ` \u2014 ${p.description}` : ""}`
      );
      item.detail = entry.description ?? `Custom macro %${entry.name}`;
      if (paramLines.length > 0) {
        item.documentation = `${item.detail}

Parameters:
${paramLines.join("\n")}`;
      } else {
        item.documentation = item.detail;
      }
    }
  } else if (!data?.type && item.label) {
    const upper = item.label.toUpperCase();
    if (PROC_CATALOG[upper]) {
      item.detail = cleanDocText(PROC_CATALOG[upper].description);
      item.data = { type: "proc", name: upper };
    } else if (FUNCTION_CATALOG[upper]) {
      const entry = FUNCTION_CATALOG[upper];
      item.detail = cleanDocText(entry.description);
      item.documentation = formatFunctionDoc(entry);
      item.data = { type: "function", name: upper };
    }
  }
  return item;
}
function getMacroCompletions(symbolIndex3) {
  const items = [];
  const seen = /* @__PURE__ */ new Set();
  const data = loadCatalogData();
  for (const entry of symbolIndex3.getSymbolsByKind(SYMBOL_KINDS.MACRO)) {
    const lower = entry.name.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    const sig = (entry.params ?? []).map((p) => p.defaultValue ? `${p.name}=${p.defaultValue}` : p.name).join(", ");
    items.push(withTier({
      label: entry.name,
      kind: import_node6.CompletionItemKind.Function,
      detail: `%${entry.name}(${sig}) \u2014 ${entry.uri}:${entry.range.start.line + 1}`,
      data: { type: "macro", name: entry.name }
    }, 1));
  }
  for (const cm of customMacroRegistry.list()) {
    const lower = cm.name.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    const sig = (cm.parameters ?? []).map((p) => p.defaultValue ? `${p.name}=${p.defaultValue}` : p.name).join(", ");
    items.push(withTier({
      label: cm.name,
      kind: import_node6.CompletionItemKind.Function,
      detail: `%${cm.name}(${sig})${cm.description ? ` \u2014 ${cm.description}` : ""}`,
      data: { type: "custom_macro", name: cm.name }
    }, 1));
  }
  for (const dir of MACRO_DIRECTIVE_COMPLETIONS) {
    if (seen.has(dir)) continue;
    seen.add(dir);
    items.push(withTier({
      label: dir,
      kind: import_node6.CompletionItemKind.Keyword,
      detail: data.macroStatements.get(`%${dir.toUpperCase()}`) ?? "Macro directive",
      data: { type: "statement", name: `%${dir.toUpperCase()}` }
    }, 2));
  }
  for (const [key, help] of data.macroFunctions.entries()) {
    const clean = key.replace(/^%+/, "");
    const lower = clean.toLowerCase();
    if (!clean || seen.has(lower)) continue;
    seen.add(lower);
    items.push(withTier({
      label: clean,
      kind: import_node6.CompletionItemKind.Function,
      detail: help,
      data: { type: "macro_function", name: key }
    }, 2));
  }
  for (const [key, help] of data.armMacros.entries()) {
    const clean = key.replace(/^%+/, "");
    const lower = clean.toLowerCase();
    if (!clean || seen.has(lower)) continue;
    seen.add(lower);
    items.push(withTier({
      label: clean,
      kind: import_node6.CompletionItemKind.Function,
      detail: help,
      data: { type: "arm_macro", name: key }
    }, 3));
  }
  for (const [key, help] of data.autocallMacros.entries()) {
    const clean = key.replace(/^%+/, "");
    const lower = clean.toLowerCase();
    if (!clean || seen.has(lower)) continue;
    seen.add(lower);
    items.push(withTier({
      label: clean,
      kind: import_node6.CompletionItemKind.Function,
      detail: help,
      data: { type: "autocall_macro", name: key }
    }, 3));
  }
  return items;
}
function getCallRoutineCompletions(isIml = false) {
  const data = loadCatalogData();
  const items = [];
  const seen = /* @__PURE__ */ new Set();
  if (isIml) {
    for (const [name, info] of data.imlCallRoutines.entries()) {
      seen.add(name);
      items.push(
        withTier(
          {
            label: name,
            kind: import_node6.CompletionItemKind.Function,
            detail: `${info.syntax} \u2014 ${info.description}`,
            data: { type: "iml_call_routine", name }
          },
          0
        )
      );
    }
  }
  for (const [name, help] of data.callRoutines.entries()) {
    if (seen.has(name)) continue;
    items.push({
      label: name,
      kind: import_node6.CompletionItemKind.Function,
      detail: help ? cleanDocText(help).split(/\r?\n/)[0] : "SAS CALL routine",
      data: { type: "call_routine", name }
    });
  }
  return items;
}
function getHashMethodCompletions(doc, position) {
  const lineText = getLineText(doc, position);
  const dotIdx = position.character > 0 && lineText[position.character - 1] === "." ? position.character - 1 : position.character;
  const objRef = extractLibraryRefBeforeDot(lineText, dotIdx);
  if (!objRef) return null;
  const fullText = doc.getText();
  const escaped = objRef.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const declRe = new RegExp(
    `\\b(?:declare|dcl)\\s+(hash|hiter|javaobj)\\s+${escaped}\\b|\\b${escaped}\\s*=\\s*_new_\\s+(hash|hiter|javaobj)\\b`,
    "i"
  );
  const m = fullText.match(declRe);
  if (!m) return null;
  const objType = (m[1] || m[2] || "").toLowerCase();
  const data = loadCatalogData();
  const items = [];
  if (objType === "javaobj") {
    for (const [name, info] of data.javaobjMethods.entries()) {
      items.push({
        label: name,
        kind: import_node6.CompletionItemKind.Method,
        detail: `${info.syntax} \u2014 ${info.description}`,
        data: { type: "javaobj_method", name }
      });
    }
    return items;
  }
  for (const [name, help] of data.hashPackageMethods.entries()) {
    const isAttr = name === "ITEM_SIZE" || name === "NUM_ITEMS";
    items.push({
      label: name,
      kind: isAttr ? import_node6.CompletionItemKind.Property : import_node6.CompletionItemKind.Method,
      detail: help ? cleanDocText(help).split(/\r?\n/)[0] : "Hash package method",
      data: { type: "hash_method", name }
    });
  }
  return items;
}
function getOdsTagsetCompletions() {
  const data = loadCatalogData();
  const items = [];
  for (const [name, help] of data.odsTagsets.entries()) {
    items.push({
      label: name,
      kind: import_node6.CompletionItemKind.Module,
      detail: help ? cleanDocText(help).split(/\r?\n/)[0] : "ODS Tagset",
      data: { type: "ods_tagset", name }
    });
  }
  return items;
}
function getOdsDestinationCompletions() {
  const data = loadCatalogData();
  const items = [];
  const seen = /* @__PURE__ */ new Set();
  const addDest = (raw, help) => {
    const clean = raw.replace(/^ODS\s+/i, "").trim();
    const upper = clean.toUpperCase();
    if (!clean || seen.has(upper)) return;
    seen.add(upper);
    items.push({
      label: clean,
      kind: import_node6.CompletionItemKind.Keyword,
      detail: help ? cleanDocText(help).split(/\r?\n/)[0] : void 0,
      data: { type: "ods_dest", name: clean }
    });
  };
  for (const [key, stmt] of data.pubsdataStatements.entries()) {
    if (/^ODS\b/i.test(key)) addDest(stmt.name ?? key, stmt.description);
  }
  const sdOds = data.serverDataProcedures.get("ODS");
  if (sdOds) {
    for (const [key, stmt] of sdOds.entries()) {
      addDest(stmt.name ?? key, stmt.help);
    }
  }
  addDest("TAGSETS.", "ODS Markup Tagset destination");
  return items;
}
function getMacroVariableCompletions(symbolIndex3) {
  const items = [];
  const seen = /* @__PURE__ */ new Set();
  for (const varEntry of [
    ...symbolIndex3.getSymbolsByKind(SYMBOL_KINDS.VARIABLE),
    ...symbolIndex3.getSymbolsByKind(SYMBOL_KINDS.PARAMETER)
  ]) {
    const lower = varEntry.name.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    const detail = `${varEntry.uri}:${varEntry.range.start.line + 1}`;
    items.push({
      label: varEntry.name,
      kind: import_node6.CompletionItemKind.Variable,
      detail,
      data: { type: "variable", name: varEntry.name }
    });
  }
  for (const autoVar of AUTO_MACRO_VARS) {
    if (seen.has(autoVar.name.toLowerCase())) continue;
    seen.add(autoVar.name.toLowerCase());
    items.push({
      label: autoVar.name,
      kind: import_node6.CompletionItemKind.Variable,
      detail: "(automatic)",
      data: { type: "variable", name: autoVar.name }
    });
  }
  return items;
}
function getDatasetCompletions(doc, position, symbolIndex3) {
  const lineText = getLineText(doc, position);
  const libRef = extractLibraryRefBeforeDot(lineText, position.character);
  const items = [];
  const seen = /* @__PURE__ */ new Set();
  const datasets = symbolIndex3.getSymbolsByKind(SYMBOL_KINDS.DATASET);
  if (libRef) {
    for (const ds of datasets) {
      if (ds.scope.toLowerCase() === libRef.toLowerCase()) {
        if (seen.has(ds.name.toLowerCase())) continue;
        seen.add(ds.name.toLowerCase());
        items.push({
          label: ds.name,
          kind: import_node6.CompletionItemKind.Reference,
          detail: `Library: ${ds.scope}`,
          data: { type: "dataset", name: ds.name }
        });
      }
    }
  }
  if (items.length === 0) {
    for (const ds of datasets) {
      if (seen.has(ds.name.toLowerCase())) continue;
      seen.add(ds.name.toLowerCase());
      items.push({
        label: ds.name,
        kind: import_node6.CompletionItemKind.Reference,
        detail: `Library: ${ds.scope}`,
        data: { type: "dataset", name: ds.name }
      });
    }
  }
  return items;
}
function getDefaultCompletions(zone, procName, stmtInfo, isMacroDefOptions, formatContext, odsDest, styleContext, isDataSetOptionContext, doc, position, symbolIndex3, localDataVars) {
  const items = [];
  if (localDataVars && localDataVars.length > 0) {
    for (const v of localDataVars) {
      items.push(
        withTier(
          {
            label: v,
            kind: import_node6.CompletionItemKind.Variable,
            detail: "Local DATA step variable",
            data: { type: "data_variable", name: v }
          },
          0
        )
      );
    }
  }
  if (symbolIndex3) {
    const seenLibs = /* @__PURE__ */ new Set();
    for (const builtIn of ["WORK", "SASHELP", "SASUSER"]) {
      seenLibs.add(builtIn);
      items.push(
        withTier(
          {
            label: builtIn,
            kind: import_node6.CompletionItemKind.Module,
            detail: "Built-in SAS library",
            data: { type: "library", name: builtIn }
          },
          2
        )
      );
    }
    for (const lib of symbolIndex3.getSymbolsByKind(SYMBOL_KINDS.LIBRARY)) {
      const up = lib.name.toUpperCase();
      if (seenLibs.has(up)) continue;
      seenLibs.add(up);
      items.push(
        withTier(
          {
            label: lib.name,
            kind: import_node6.CompletionItemKind.Module,
            detail: `LIBNAME library (${lib.range.start.line + 1})`,
            data: { type: "library", name: lib.name }
          },
          1
        )
      );
    }
    for (const fn of symbolIndex3.getSymbolsByKind(SYMBOL_KINDS.FCMP_FUNCTION)) {
      const sig = (fn.params ?? []).map((p) => p.name).join(", ");
      items.push(
        withTier(
          {
            label: fn.name,
            kind: import_node6.CompletionItemKind.Function,
            detail: `User FCMP ${fn.scope}: ${fn.name}(${sig})`,
            data: { type: "fcmp_function", name: fn.name }
          },
          0
        )
      );
    }
  }
  if (zone === "global" || zone === "data" || zone === "proc") {
    for (const kw of SAS_KEYWORDS) {
      items.push(withTier({
        label: kw,
        kind: import_node6.CompletionItemKind.Keyword,
        data: { type: "keyword", name: kw }
      }, 3));
    }
  }
  if (zone === "global" || zone === "macro") {
    for (const [name] of Object.entries(PROC_CATALOG)) {
      items.push(withTier({
        label: name,
        kind: import_node6.CompletionItemKind.Class,
        data: { type: "proc", name }
      }, 3));
    }
  }
  for (const [name, entry] of Object.entries(FUNCTION_CATALOG)) {
    const paramPreview = entry.params.map((p) => p.name).join(", ");
    items.push(withTier({
      label: name,
      kind: import_node6.CompletionItemKind.Function,
      detail: `${name}(${paramPreview})`,
      data: { type: "function", name }
    }, 3));
  }
  appendZoneStatements(
    items,
    zone,
    procName,
    stmtInfo,
    isMacroDefOptions,
    formatContext,
    odsDest,
    styleContext,
    isDataSetOptionContext,
    doc,
    position,
    symbolIndex3
  );
  return items;
}
function appendZoneStatements(items, zone, procName, stmtInfo, isMacroDefOptions, formatContext, odsDest, styleContext, isDataSetOptionContext, doc, position, symbolIndex3) {
  const data = loadCatalogData();
  const byKey = /* @__PURE__ */ new Map();
  for (const item of items) {
    byKey.set(`${item.kind}:${item.label.toUpperCase()}`, item);
  }
  const addItem = (item, tier = 1) => {
    withTier(item, tier);
    const key = `${item.kind}:${item.label.toUpperCase()}`;
    const existing = byKey.get(key);
    if (existing) {
      existing.data = item.data;
      if (item.detail && !existing.detail) existing.detail = item.detail;
      if (item.sortText && (!existing.sortText || item.sortText < existing.sortText)) {
        existing.sortText = item.sortText;
      }
      return;
    }
    byKey.set(key, item);
    items.push(item);
  };
  if (zone === "data") {
    for (const name of data.dataStepStatements.keys()) {
      addItem({
        label: name,
        kind: import_node6.CompletionItemKind.Keyword,
        data: { type: "statement", name }
      }, 2);
    }
  } else if (zone === "macro") {
    for (const name of data.macroStatements.keys()) {
      addItem({
        label: name,
        kind: import_node6.CompletionItemKind.Keyword,
        data: { type: "statement", name }
      }, 2);
    }
    for (const name of data.macroFunctions.keys()) {
      addItem({
        label: name,
        kind: import_node6.CompletionItemKind.Keyword,
        data: { type: "macro_function", name }
      }, 2);
    }
  } else if (zone === "proc") {
    for (const name of data.globalProcedureStatements.keys()) {
      addItem({
        label: name,
        kind: import_node6.CompletionItemKind.Keyword,
        data: { type: "statement", name }
      }, 2);
    }
    const procUpper = procName?.toUpperCase();
    if (procUpper) {
      const pubProc = data.pubsdataProcedures.get(procUpper);
      if (pubProc?.statements) {
        for (const stmt of pubProc.statements) {
          if (stmt.name && !/^PROC\b/i.test(stmt.name)) {
            addItem({
              label: stmt.name,
              kind: import_node6.CompletionItemKind.Keyword,
              detail: stmt.description ? cleanDocText(stmt.description) : void 0,
              data: { type: "statement", name: stmt.name }
            }, 1);
          }
          if (stmt.name && /^PROC\b/i.test(stmt.name) && stmt.arguments) {
            for (const arg of stmt.arguments) {
              if (arg.name && !arg.placeholder) {
                addItem({
                  label: arg.name,
                  kind: import_node6.CompletionItemKind.Property,
                  detail: arg.description ? cleanDocText(arg.description) : void 0,
                  data: { type: "option", name: arg.name, procName: procUpper, stmtName: stmt.name }
                }, 1);
              }
            }
          }
        }
      }
      if (stmtInfo?.stmtName) {
        const pubStmt = findPubsdataStatement(pubProc, stmtInfo.stmtName);
        if ((stmtInfo.afterEquals || stmtInfo.insideParensOfOption) && stmtInfo.currentOption) {
          const activeArg = findPubsdataArg(pubStmt?.arguments, stmtInfo.currentOption);
          if (activeArg?.arguments) {
            for (const sub of activeArg.arguments) {
              if (sub.name && !sub.placeholder) {
                addItem({
                  label: sub.name,
                  kind: sub.type === "value" ? import_node6.CompletionItemKind.Value : import_node6.CompletionItemKind.Property,
                  detail: sub.description ? cleanDocText(sub.description) : void 0,
                  data: { type: "option", name: sub.name, procName: procUpper, stmtName: stmtInfo.stmtName }
                }, 0);
              }
            }
          }
        }
        for (const opt of getProcStatementOptions(procUpper, stmtInfo.stmtName, data)) {
          addItem({
            label: opt.name,
            kind: import_node6.CompletionItemKind.Property,
            detail: opt.description ? cleanDocText(opt.description) : void 0,
            data: { type: "option", name: opt.name, procName: procUpper, stmtName: stmtInfo.stmtName }
          }, 1);
        }
        if (/^(OUTPUT|TABLES|VAR|CLASS)$/i.test(stmtInfo.stmtName) || /^(MEANS|SUMMARY|TABULATE|FREQ)$/i.test(procUpper)) {
          for (const stat of data.statisticsKeywords.keys()) {
            addItem({
              label: stat,
              kind: import_node6.CompletionItemKind.Keyword,
              data: { type: "stat_keyword", name: stat }
            }, 1);
          }
        }
      }
    }
    if (!procUpper || procUpper === "SQL") {
      for (const name of data.sqlKeywords.keys()) {
        addItem({
          label: name,
          kind: import_node6.CompletionItemKind.Keyword,
          data: { type: "statement", name }
        }, 2);
      }
    }
    if (procUpper === "DS2") {
      for (const [name, help] of data.ds2Functions.entries()) {
        addItem({
          label: name,
          kind: import_node6.CompletionItemKind.Function,
          detail: help ? cleanDocText(help).split(/\r?\n/)[0] : void 0,
          data: { type: "ds2_function", name }
        });
      }
      for (const [name, help] of data.ds2Keywords.entries()) {
        addItem({
          label: name,
          kind: import_node6.CompletionItemKind.Keyword,
          detail: help ? cleanDocText(help).split(/\r?\n/)[0] : void 0,
          data: { type: "ds2_keyword", name }
        });
      }
    }
    if (procUpper === "IML") {
      for (const [name, desc] of data.imlStatements.entries()) {
        addItem({
          label: name,
          kind: import_node6.CompletionItemKind.Keyword,
          detail: desc,
          data: { type: "iml_statement", name }
        }, 0);
      }
      for (const [name, info] of data.imlFunctions.entries()) {
        addItem({
          label: name,
          kind: import_node6.CompletionItemKind.Function,
          detail: `${info.syntax} \u2014 ${info.description}`,
          data: { type: "iml_function", name }
        }, 1);
      }
      for (const [name, info] of data.imlCallRoutines.entries()) {
        addItem({
          label: name,
          kind: import_node6.CompletionItemKind.Function,
          detail: `${info.syntax} \u2014 ${info.description}`,
          data: { type: "iml_call_routine", name }
        }, 2);
      }
    }
    if (procUpper === "STATGRAPH" || procUpper === "DEFINE_TAGSET" || procUpper === "DEFINE_EVENT") {
      const sdMap = data.serverDataProcedures.get(procUpper);
      if (sdMap) {
        for (const [name, stmt] of sdMap.entries()) {
          addItem({
            label: name,
            kind: import_node6.CompletionItemKind.Keyword,
            detail: stmt.help ? cleanDocText(stmt.help).split(/\r?\n/)[0] : void 0,
            data: { type: "statement", name }
          });
        }
        if (stmtInfo?.stmtName) {
          const sdStmt = sdMap.get(stmtInfo.stmtName.toUpperCase());
          if (sdStmt) {
            for (const opt of sdStmt.options.values()) {
              addItem({
                label: opt.name,
                kind: import_node6.CompletionItemKind.Property,
                detail: opt.help ? cleanDocText(opt.help).split(/\r?\n/)[0] : void 0,
                data: { type: "option", name: opt.name, procName: procUpper, stmtName: sdStmt.name }
              });
            }
          }
        }
      }
    }
  }
  if (odsDest) {
    const linePrefix = doc && position ? getLineText(doc, position).slice(0, position.character) : "";
    if (/\boptions\s*\([^)]*$/i.test(linePrefix)) {
      const subOpts = data.odsOptionsSuboptions.get(odsDest.toUpperCase());
      if (subOpts) {
        for (const sub of subOpts) {
          addItem({
            label: sub.name,
            kind: import_node6.CompletionItemKind.Property,
            detail: sub.description,
            data: { type: "ods_suboption", name: sub.name, stmtName: `ODS ${odsDest}` }
          }, 0);
        }
      }
    }
    const normalizedDest = odsDest.startsWith("TAGSETS.") && odsDest !== "TAGSETS.RTF" ? "ODS MARKUP" : `ODS ${odsDest}`;
    const pubOds = data.pubsdataStatements.get(normalizedDest);
    if (pubOds?.arguments) {
      for (const arg of pubOds.arguments) {
        if (arg.name && !arg.placeholder) {
          addItem({
            label: arg.name,
            kind: import_node6.CompletionItemKind.Property,
            detail: arg.description ? cleanDocText(arg.description) : void 0,
            data: { type: "option", name: arg.name, stmtName: normalizedDest }
          });
        }
      }
    }
    const sdOdsStmt = data.serverDataProcedures.get("ODS")?.get(`ODS ${odsDest}`) ?? data.serverDataProcedures.get("ODS")?.get(normalizedDest);
    if (sdOdsStmt) {
      for (const opt of sdOdsStmt.options.values()) {
        addItem({
          label: opt.name,
          kind: import_node6.CompletionItemKind.Property,
          detail: opt.help ? cleanDocText(opt.help).split(/\r?\n/)[0] : void 0,
          data: { type: "option", name: opt.name, stmtName: "ODS" }
        });
      }
    }
  }
  if (doc && position) {
    const lp = getLineText(doc, position).slice(0, position.character);
    const lpMatch = lp.match(/\b(haxis|vaxis|maxis|raxis|gaxis|legend)\s*=\s*[a-zA-Z0-9_]*$/i);
    const optUp = (stmtInfo?.afterEquals && stmtInfo.currentOption ? stmtInfo.currentOption.toUpperCase() : null) ?? (lpMatch ? lpMatch[1].toUpperCase() : null);
    const graphRefKind = optUp ? /^(?:HAXIS|VAXIS|MAXIS|RAXIS|GAXIS)$/.test(optUp) ? "axis" : optUp === "LEGEND" ? "legend" : null : null;
    if (graphRefKind) {
      const defRe = new RegExp(`(?:^|;|\\r?\\n)\\s*(${graphRefKind}\\d+)\\b`, "gi");
      const fullText = doc.getText();
      let dm;
      while ((dm = defRe.exec(fullText)) !== null) {
        const refName = dm[1];
        addItem({
          label: refName,
          kind: import_node6.CompletionItemKind.Reference,
          detail: `Defined ${graphRefKind.toUpperCase()} statement in this file`,
          data: { type: "graph_ref", name: refName }
        }, 0);
      }
    }
  }
  if (styleContext === "location") {
    for (const [name, help] of data.styleLocations.entries()) {
      addItem({
        label: name,
        kind: import_node6.CompletionItemKind.EnumMember,
        detail: help ? cleanDocText(help).split(/\r?\n/)[0] : void 0,
        data: { type: "style_loc", name }
      }, 0);
    }
  } else if (styleContext === "attribute") {
    for (const opt of data.styleAttributes.values()) {
      addItem({
        label: opt.name,
        kind: import_node6.CompletionItemKind.Property,
        detail: opt.help ? cleanDocText(opt.help).split(/\r?\n/)[0] : void 0,
        data: { type: "style_attr", name: opt.name }
      }, 0);
    }
  } else if (styleContext === "element") {
    for (const [name, help] of data.styleElements.entries()) {
      addItem({
        label: name,
        kind: import_node6.CompletionItemKind.Class,
        detail: help ? cleanDocText(help).split(/\r?\n/)[0] : void 0,
        data: { type: "style_elem", name }
      }, 0);
    }
  }
  if (isMacroDefOptions) {
    for (const opt of data.macroDefOptions.values()) {
      addItem({
        label: opt.name,
        kind: import_node6.CompletionItemKind.Property,
        detail: opt.help ? cleanDocText(opt.help).split(/\r?\n/)[0] : void 0,
        data: { type: "macro_def_option", name: opt.name }
      }, 0);
    }
  }
  if (formatContext === "format") {
    if (symbolIndex3) {
      for (const fmt of symbolIndex3.getSymbolsByKind(SYMBOL_KINDS.FORMAT)) {
        addItem({
          label: `${fmt.name}.`,
          kind: import_node6.CompletionItemKind.TypeParameter,
          detail: `User PROC FORMAT (${fmt.scope})`,
          data: { type: "format", name: fmt.name }
        }, 0);
      }
    }
    for (const name of data.formats.keys()) {
      addItem({
        label: name,
        kind: import_node6.CompletionItemKind.TypeParameter,
        data: { type: "format", name }
      }, 0);
    }
  } else if (formatContext === "informat") {
    for (const name of data.informats.keys()) {
      addItem({
        label: name,
        kind: import_node6.CompletionItemKind.TypeParameter,
        data: { type: "informat", name }
      }, 0);
    }
  }
  if (isDataSetOptionContext) {
    for (const [optName, help] of data.dataSetOptions.entries()) {
      addItem({
        label: optName,
        kind: import_node6.CompletionItemKind.Property,
        detail: help ? cleanDocText(help).split(/\r?\n/)[0] : "SAS data set option",
        data: { type: "dataset_option", name: optName }
      }, 0);
    }
  }
  if (stmtInfo?.stmtName && (zone === "global" || zone === "data" || zone === "macro")) {
    const stmtOpts = getGlobalStatementOptions(stmtInfo.stmtName, data);
    if (stmtInfo.afterEquals && stmtInfo.currentOption) {
      const hit = stmtOpts.find(
        (o) => o.name.replace(/=+$/, "").toUpperCase() === stmtInfo.currentOption
      );
      if (hit?.serverEntry?.values.length) {
        for (const val of hit.serverEntry.values) {
          addItem({
            label: val.name,
            kind: import_node6.CompletionItemKind.Value,
            detail: val.help ? cleanDocText(val.help) : void 0,
            data: { type: "value", name: val.name }
          }, 0);
        }
      }
      if (hit?.pubArg?.arguments) {
        for (const sub of hit.pubArg.arguments) {
          if (sub.name && !sub.placeholder) {
            addItem({
              label: sub.name,
              kind: import_node6.CompletionItemKind.Value,
              detail: sub.description ? cleanDocText(sub.description) : void 0,
              data: { type: "value", name: sub.name }
            }, 0);
          }
        }
      }
    }
    for (const opt of stmtOpts) {
      addItem({
        label: opt.name,
        kind: import_node6.CompletionItemKind.Property,
        detail: opt.description ? cleanDocText(opt.description) : void 0,
        data: { type: "option", name: opt.name, stmtName: stmtInfo.stmtName }
      }, 1);
    }
    const sdCtx = zone === "macro" ? "MACRO" : "DATA";
    const sdStmt = data.serverDataProcedures.get(sdCtx)?.get(stmtInfo.stmtName.toUpperCase());
    if (sdStmt) {
      for (const opt of sdStmt.options.values()) {
        addItem({
          label: opt.name,
          kind: import_node6.CompletionItemKind.Property,
          detail: opt.help ? cleanDocText(opt.help).split(/\r?\n/)[0] : void 0,
          data: { type: "option", name: opt.name, stmtName: stmtInfo.stmtName }
        }, 1);
      }
    }
  }
  const COLOR_OPTION_RE = /^(?:c|color|bcolor|cback|ctext|cframe|coutline|cfill|cbypass|caxis|cby|cfreq|chigh|clow|cpattern|csymbol|foreground|background|backgroundcolor|bordercolor|linecolor|fillcolor|textcolor|markercolor|datacolors|datacontrastcolors|colormodel)$/i;
  if ((stmtInfo?.afterEquals || stmtInfo?.insideParensOfOption) && stmtInfo.currentOption) {
    const stmtOpts = stmtInfo.stmtName ? getGlobalStatementOptions(stmtInfo.stmtName, data) : [];
    const hitOpt = stmtOpts.find(
      (o) => o.name.replace(/=+$/, "").toUpperCase() === stmtInfo.currentOption
    );
    const isColorOpt = hitOpt?.serverEntry?.type === "C" || COLOR_OPTION_RE.test(stmtInfo.currentOption);
    if (isColorOpt) {
      for (const c of data.sasColors) {
        addItem({
          label: c.name,
          kind: import_node6.CompletionItemKind.Color,
          detail: c.hex || "SAS Color",
          data: { type: "color", name: c.name }
        }, 0);
      }
    }
  }
}
function getLineText(doc, position) {
  return doc.getText({
    start: { line: position.line, character: 0 },
    end: { line: position.line, character: 9999 }
  });
}
function extractLibraryRefBeforeDot(lineText, dotChar) {
  let i = dotChar - 1;
  let id = "";
  while (i >= 0 && /[a-zA-Z0-9_]/.test(lineText[i])) {
    id = lineText[i] + id;
    i--;
  }
  return id.length > 0 ? id : null;
}

// src/signature-help.ts
var import_node7 = __toESM(require_node3(), 1);
function handleSignatureHelp(params, documents2, _parser, symbolIndex3) {
  const doc = documents2.get(params.textDocument.uri);
  if (!doc) return null;
  const position = params.position;
  const text = doc.getText();
  const lines = text.split(/\r?\n/);
  const lineIdx = position.line;
  const colIdx = position.character;
  let parenLine = -1;
  let parenCol = -1;
  let depth = 0;
  const maskedLines = maskQuotedStrings(lines);
  for (let l = lineIdx; l >= 0 && l >= lineIdx - 10; l--) {
    const line = maskedLines[l] || "";
    const startCol = l === lineIdx ? colIdx - 1 : line.length - 1;
    for (let c = startCol; c >= 0; c--) {
      const ch = line[c];
      if (ch === ")") {
        depth++;
      } else if (ch === "(") {
        if (depth === 0) {
          parenLine = l;
          parenCol = c;
          break;
        }
        depth--;
      }
    }
    if (parenLine >= 0) break;
  }
  if (parenLine < 0) return null;
  const parenLineText = lines[parenLine] || "";
  const extracted = extractFunctionNameBeforeParen(parenLineText, parenCol);
  if (!extracted) return null;
  const activeParam = computeActiveParameter(maskedLines, parenLine, parenCol, position);
  const { name, isMacro, isCall, isMethod } = extracted;
  const upper = name.toUpperCase();
  const data = loadCatalogData();
  if (isMacro && (upper === "SYSFUNC" || upper === "QSYSFUNC") && activeParam >= 1) {
    return {
      signatures: [
        {
          label: `%${upper}(function(argument-1, ...), <format>)`,
          documentation: `Executes a SAS function in the macro processor and optionally formats the result with a SAS format.`,
          parameters: [
            import_node7.ParameterInformation.create("function(args)", "SAS function call to execute."),
            import_node7.ParameterInformation.create("format?", "Optional SAS format applied to the return value (e.g. BEST12., DATE9.).")
          ]
        }
      ],
      activeSignature: 0,
      activeParameter: Math.min(activeParam, 1)
    };
  }
  if (isCall) {
    if (symbolIndex3) {
      const fcmpSub = symbolIndex3.lookup(name).find((e) => e.kind === SYMBOL_KINDS.FCMP_FUNCTION);
      if (fcmpSub) {
        return buildFcmpSignatureHelp(fcmpSub, activeParam, true);
      }
    }
    const callOverlay = CALL_ROUTINE_SIGNATURES[upper];
    if (callOverlay) {
      const routineHelp2 = data.callRoutines.get(upper);
      return buildCallOverlaySignatureHelp(callOverlay, routineHelp2, activeParam);
    }
    const pubFn2 = data.pubsdataFunctions.get(`CALL ${upper}`) ?? data.pubsdataFunctions.get(upper);
    const routineHelp = data.callRoutines.get(upper);
    if (pubFn2) {
      return buildPubsdataSignatureHelp(`CALL ${upper}`, pubFn2, activeParam);
    }
    const ctxEntries = data.sasContextPrompts.get(upper) ?? data.sasContextPrompts.get(`CALL ${upper}`);
    if (ctxEntries && ctxEntries.length > 0) {
      return buildContextPromptSignatureHelp(`CALL ${upper}`, ctxEntries, activeParam);
    }
    const imlCall = data.imlCallRoutines.get(upper);
    if (imlCall) {
      return buildInlineSyntaxSignatureHelp(
        `CALL ${upper}`,
        `${imlCall.description}
Syntax: ${imlCall.syntax}`,
        activeParam
      );
    }
    if (routineHelp) {
      return buildInlineSyntaxSignatureHelp(`CALL ${upper}`, routineHelp, activeParam);
    }
    return null;
  }
  if (isMethod) {
    const hashDoc = data.hashMethodDocs.get(upper);
    if (hashDoc) {
      return buildInlineSyntaxSignatureHelp(
        upper,
        `${hashDoc.description}
Syntax: ${hashDoc.syntax}`,
        activeParam
      );
    }
    const javaDoc = data.javaobjMethods.get(upper);
    if (javaDoc) {
      return buildInlineSyntaxSignatureHelp(
        upper,
        `${javaDoc.description}
Syntax: ${javaDoc.syntax}`,
        activeParam
      );
    }
    const hashHelp = data.hashPackageMethods.get(upper);
    if (hashHelp) {
      return buildInlineSyntaxSignatureHelp(upper, hashHelp, activeParam);
    }
    return null;
  }
  if (isMacro) {
    if (symbolIndex3) {
      const macroEntry = symbolIndex3.lookup(name).find((e) => e.kind === SYMBOL_KINDS.MACRO);
      if (macroEntry) {
        const macroParams = macroEntry.params ?? [];
        const paramLabels = macroParams.map(
          (p) => p.defaultValue ? `${p.name}=${p.defaultValue}` : p.name
        );
        const label = `%${macroEntry.name}(${paramLabels.join(", ")})`;
        const parameters = paramLabels.map((pl) => import_node7.ParameterInformation.create(pl));
        return {
          signatures: [
            {
              label,
              documentation: `User macro defined in ${macroEntry.uri}:${macroEntry.range.start.line + 1}`,
              parameters
            }
          ],
          activeSignature: 0,
          activeParameter: parameters.length > 0 ? Math.min(activeParam, parameters.length - 1) : 0
        };
      }
    }
    const customMacro = customMacroRegistry.get(name);
    if (customMacro) {
      const macroParams = customMacro.parameters ?? [];
      const paramLabels = macroParams.map(
        (p) => p.defaultValue ? `${p.name}=${p.defaultValue}` : p.name
      );
      const label = `%${customMacro.name}(${paramLabels.join(", ")})`;
      const parameters = macroParams.map(
        (p, idx) => import_node7.ParameterInformation.create(paramLabels[idx], p.description)
      );
      return {
        signatures: [
          {
            label,
            documentation: customMacro.description,
            parameters
          }
        ],
        activeSignature: 0,
        activeParameter: parameters.length > 0 ? Math.min(activeParam, parameters.length - 1) : 0
      };
    }
    const pubMacro = data.pubsdataFunctions.get(`%${upper}`) ?? data.pubsdataFunctions.get(upper);
    if (pubMacro) {
      return buildPubsdataSignatureHelp(`%${upper}`, pubMacro, activeParam);
    }
    const flatMacroHelp = data.macroFunctions.get(`%${upper}`) ?? data.macroFunctions.get(upper);
    if (flatMacroHelp) {
      return {
        signatures: [
          {
            label: `%${upper}(...)`,
            documentation: cleanDocText(flatMacroHelp),
            parameters: []
          }
        ],
        activeSignature: 0,
        activeParameter: 0
      };
    }
    return null;
  }
  if (symbolIndex3) {
    const fcmpEntry = symbolIndex3.lookup(name).find((e) => e.kind === SYMBOL_KINDS.FCMP_FUNCTION);
    if (fcmpEntry) {
      return buildFcmpSignatureHelp(fcmpEntry, activeParam, false);
    }
  }
  const entry = FUNCTION_CATALOG[upper];
  const pubFn = data.pubsdataFunctions.get(upper);
  if (entry) {
    if (pubFn && pubFn.syntax?.help && /Form\s+2\s*:/i.test(pubFn.syntax.help)) {
      return buildPubsdataSignatureHelp(upper, pubFn, activeParam);
    }
    const pubArgs = pubFn?.syntax?.arguments ?? [];
    const paramLabels = entry.params.map(
      (p) => `${decodeHtmlEntities(p.name)}: ${p.type}${p.required ? "" : "?"}`
    );
    const label = `${entry.name}(${paramLabels.join(", ")})`;
    const parameters = entry.params.map((p, idx) => {
      const pubMatch = pubArgs.find((a) => (a.name ?? "").toLowerCase() === p.name.toLowerCase()) ?? pubArgs[idx];
      const doc2 = pubMatch?.description ? cleanDocText(pubMatch.description) : void 0;
      return import_node7.ParameterInformation.create(`${decodeHtmlEntities(p.name)}: ${p.type}`, doc2);
    });
    const sig = {
      label,
      documentation: cleanDocText(entry.description),
      parameters
    };
    return {
      signatures: [sig],
      activeSignature: 0,
      activeParameter: parameters.length > 0 ? Math.min(activeParam, parameters.length - 1) : 0
    };
  }
  if (pubFn) {
    return buildPubsdataSignatureHelp(upper, pubFn, activeParam);
  }
  const ds2Ctx = data.ds2ContextPrompts.get(upper);
  const inDs2 = isInsideProc(lines, parenLine, "DS2");
  if (inDs2 && ds2Ctx && ds2Ctx.length > 0) {
    return buildContextPromptSignatureHelp(upper, ds2Ctx, activeParam);
  }
  const inIml = isInsideProc(lines, parenLine, "IML");
  if (inIml) {
    const imlFn = data.imlFunctions.get(upper);
    if (imlFn) {
      return buildInlineSyntaxSignatureHelp(
        upper,
        `${imlFn.description}
Syntax: ${imlFn.syntax}`,
        activeParam
      );
    }
  }
  const sasCtx = data.sasContextPrompts.get(upper);
  if (sasCtx && sasCtx.length > 0) {
    return buildContextPromptSignatureHelp(upper, sasCtx, activeParam);
  }
  if (ds2Ctx && ds2Ctx.length > 0) {
    return buildContextPromptSignatureHelp(upper, ds2Ctx, activeParam);
  }
  const ds2Help = data.ds2Functions.get(upper);
  if (ds2Help) {
    return buildInlineSyntaxSignatureHelp(upper, ds2Help, activeParam);
  }
  const imlFnFallback = data.imlFunctions.get(upper);
  if (imlFnFallback) {
    return buildInlineSyntaxSignatureHelp(
      upper,
      `${imlFnFallback.description}
Syntax: ${imlFnFallback.syntax}`,
      activeParam
    );
  }
  return null;
}
function maskQuotedStrings(lines) {
  let quote = null;
  const out = [];
  for (const line of lines) {
    let masked = "";
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (quote) {
        if (ch === quote) {
          if (line[i + 1] === quote) {
            masked += "  ";
            i++;
          } else {
            quote = null;
            masked += ch;
          }
        } else {
          masked += " ";
        }
      } else if (ch === "'" || ch === '"') {
        quote = ch;
        masked += ch;
      } else {
        masked += ch;
      }
    }
    out.push(masked);
  }
  return out;
}
function buildFcmpSignatureHelp(entry, activeParam, isCall) {
  const params = (entry.params ?? []).map((p) => import_node7.ParameterInformation.create(p.name));
  const paramNames = (entry.params ?? []).map((p) => p.name);
  const prefix = isCall ? "CALL " : "";
  return {
    signatures: [
      {
        label: `${prefix}${entry.name}(${paramNames.join(", ")})`,
        documentation: `User-defined PROC FCMP ${entry.scope} (${entry.uri}:${entry.range.start.line + 1})`,
        parameters: params
      }
    ],
    activeSignature: 0,
    activeParameter: params.length > 0 ? Math.min(activeParam, params.length - 1) : 0
  };
}
function isInsideProc(lines, fromLine, targetProc) {
  const procRe = /^\s*proc\s+([a-zA-Z_][a-zA-Z0-9_]*)\b/i;
  const endRe = /^\s*(?:quit|data)\b/i;
  for (let l = fromLine; l >= 0; l--) {
    const line = lines[l] || "";
    const m = line.match(procRe);
    if (m) return m[1].toUpperCase() === targetProc.toUpperCase();
    if (l < fromLine && endRe.test(line)) return false;
  }
  return false;
}
function buildContextPromptSignatureHelp(displayName, entries, activeParam) {
  const signatures = entries.map((entry) => {
    const parameters = entry.parameters.map(
      (p) => import_node7.ParameterInformation.create(
        cleanDocText(p.name),
        p.description ? cleanDocText(p.description) : void 0
      )
    );
    const paramNames = parameters.map((p) => typeof p.label === "string" ? p.label : "");
    return {
      label: `${displayName}(${paramNames.join(", ")})`,
      documentation: entry.definition ? cleanDocText(entry.definition) : void 0,
      parameters
    };
  });
  let activeSignature = 0;
  const matchIdx = signatures.findIndex((s) => (s.parameters?.length ?? 0) > activeParam);
  if (matchIdx >= 0) activeSignature = matchIdx;
  const activeLen = signatures[activeSignature]?.parameters?.length ?? 0;
  return {
    signatures,
    activeSignature,
    activeParameter: activeLen > 0 ? Math.min(activeParam, activeLen - 1) : 0
  };
}
function buildPubsdataSignatureHelp(displayName, pubFn, activeParam) {
  const args = pubFn.syntax?.arguments ?? [];
  const docText = pubFn.description ? cleanDocText(pubFn.description) : pubFn.syntax?.help ? cleanSyntaxHelp(pubFn.syntax.help) : void 0;
  const rawHelp = pubFn.syntax?.help ? cleanSyntaxHelp(pubFn.syntax.help).replace(/\r\n?/g, "\n") : "";
  const formLines = rawHelp.split("\n").map((l) => l.trim()).filter((l) => /^Form\s+\d+\s*:/i.test(l));
  if (formLines.length > 1) {
    const signatures = formLines.map((fl) => {
      const cleaned = fl.replace(/^Form\s+\d+\s*:\s*/i, "").replace(/;$/, "").trim();
      const innerMatch = cleaned.match(/\(([^)]*)\)/);
      const rawParams = innerMatch ? innerMatch[1].split(",").map((s) => s.trim()).filter(Boolean) : [];
      const parameters2 = rawParams.map((rp) => {
        const cleanRp = rp.replace(/[<>]/g, "").trim();
        const argDoc = args.find(
          (a) => (a.name ?? "").toLowerCase() === cleanRp.toLowerCase()
        );
        return import_node7.ParameterInformation.create(
          cleanRp,
          argDoc?.description ? cleanDocText(argDoc.description) : void 0
        );
      });
      return {
        label: cleaned,
        documentation: docText,
        parameters: parameters2
      };
    });
    let activeSignature = 0;
    const matchIdx = signatures.findIndex(
      (s) => (s.parameters?.length ?? 0) > activeParam
    );
    if (matchIdx >= 0) activeSignature = matchIdx;
    const activeParamsLen = signatures[activeSignature]?.parameters?.length ?? 0;
    return {
      signatures,
      activeSignature,
      activeParameter: activeParamsLen > 0 ? Math.min(activeParam, activeParamsLen - 1) : 0
    };
  }
  const paramLabels = args.map(
    (a) => `${decodeHtmlEntities(a.name ?? "arg")}: ${a.type ?? a.dataTypes?.[0] ?? "any"}${a.optional === false ? "" : "?"}`
  );
  const parameters = args.map(
    (a) => import_node7.ParameterInformation.create(
      `${decodeHtmlEntities(a.name ?? "arg")}: ${a.type ?? a.dataTypes?.[0] ?? "any"}`,
      a.description ? cleanDocText(a.description) : void 0
    )
  );
  return {
    signatures: [
      {
        label: `${displayName}(${paramLabels.join(", ")})`,
        documentation: docText,
        parameters
      }
    ],
    activeSignature: 0,
    activeParameter: parameters.length > 0 ? Math.min(activeParam, parameters.length - 1) : 0
  };
}
function buildInlineSyntaxSignatureHelp(displayName, helpText, activeParam) {
  const cleaned = cleanDocText(helpText);
  const synMatch = cleaned.match(/Syntax:\s*([^\r\n]+)/i);
  const label = synMatch ? synMatch[1].trim() : `${displayName}(...)`;
  const innerMatch = label.match(/\(([^)]*)\)/);
  const params = innerMatch ? innerMatch[1].split(",").map((s) => s.trim()).filter(Boolean).map((p) => import_node7.ParameterInformation.create(p)) : [];
  return {
    signatures: [{ label, documentation: cleaned, parameters: params }],
    activeSignature: 0,
    activeParameter: params.length > 0 ? Math.min(activeParam, params.length - 1) : 0
  };
}
function extractFunctionNameBeforeParen(lineText, parenCol) {
  let i = parenCol - 1;
  while (i >= 0 && /\s/.test(lineText[i])) i--;
  let name = "";
  while (i >= 0 && /[a-zA-Z0-9_]/.test(lineText[i])) {
    name = lineText[i] + name;
    i--;
  }
  if (!name) return null;
  const isMacro = i >= 0 && lineText[i] === "%";
  const isMethod = i >= 0 && lineText[i] === ".";
  const before = lineText.slice(0, i + 1);
  const isCall = !isMacro && !isMethod && /\bcall\s+$/i.test(before);
  return { name, isMacro, isCall, isMethod };
}
function computeActiveParameter(lines, parenLine, parenCol, cursor) {
  let commas = 0;
  let depth = 0;
  let l = parenLine;
  let c = parenCol + 1;
  while (l < lines.length) {
    const line = lines[l] || "";
    const endCol = l === cursor.line ? cursor.character : line.length;
    while (c < endCol) {
      const ch = line[c];
      if (ch === "(") {
        depth++;
      } else if (ch === ")") {
        if (depth === 0) return commas;
        depth--;
      } else if (ch === "," && depth === 0) {
        commas++;
      }
      c++;
    }
    if (l === cursor.line) break;
    l++;
    c = 0;
  }
  return commas;
}
var CALL_ROUTINE_SIGNATURES = {
  SYMPUT: {
    label: "CALL SYMPUT(macro-variable, value)",
    params: ["macro-variable: character", "value: character | numeric"]
  },
  SYMPUTX: {
    label: "CALL SYMPUTX(macro-variable, value, <symbol-table>)",
    params: ["macro-variable: character", "value: character | numeric", "symbol-table?: 'G' | 'L' | 'F'"]
  },
  EXECUTE: {
    label: "CALL EXECUTE(argument)",
    params: ["argument: character"]
  },
  MISSING: {
    label: "CALL MISSING(variable-1 <, ...variable-n>)",
    params: ["variable-1: any", "...variable-n?: any"]
  },
  SORTN: {
    label: "CALL SORTN(variable-1 <, ...variable-n>)",
    params: ["variable-1: numeric", "...variable-n?: numeric"]
  },
  SORTC: {
    label: "CALL SORTC(variable-1 <, ...variable-n>)",
    params: ["variable-1: character", "...variable-n?: character"]
  },
  PRXCHANGE: {
    label: "CALL PRXCHANGE(regular-expression-id, times, source <, new-source, result-length, truncation-value, number-of-changes>)",
    params: [
      "regular-expression-id: numeric",
      "times: numeric",
      "source: character",
      "new-source?: character",
      "result-length?: numeric",
      "truncation-value?: numeric",
      "number-of-changes?: numeric"
    ]
  },
  PRXSUBSTR: {
    label: "CALL PRXSUBSTR(regular-expression-id, source, position <, length>)",
    params: ["regular-expression-id: numeric", "source: character", "position: numeric", "length?: numeric"]
  },
  PRXNEXT: {
    label: "CALL PRXNEXT(regular-expression-id, start, stop, source, position, length)",
    params: ["regular-expression-id: numeric", "start: numeric", "stop: numeric", "source: character", "position: numeric", "length: numeric"]
  },
  PRXPOSN: {
    label: "CALL PRXPOSN(regular-expression-id, capture-buffer, position <, length>)",
    params: ["regular-expression-id: numeric", "capture-buffer: numeric", "position: numeric", "length?: numeric"]
  },
  PRXDEBUG: {
    label: "CALL PRXDEBUG(on-off)",
    params: ["on-off: numeric (0 | 1)"]
  },
  PRXFREE: {
    label: "CALL PRXFREE(regular-expression-id)",
    params: ["regular-expression-id: numeric"]
  },
  SCAN: {
    label: "CALL SCAN(string, count, position, length <, delimiters, modifiers>)",
    params: ["string: character", "count: numeric", "position: numeric", "length: numeric", "delimiters?: character", "modifiers?: character"]
  },
  SCANQ: {
    label: "CALL SCANQ(string, count, position, length <, delimiters, modifiers>)",
    params: ["string: character", "count: numeric", "position: numeric", "length: numeric", "delimiters?: character", "modifiers?: character"]
  },
  CATS: {
    label: "CALL CATS(result, item-1 <, ...item-n>)",
    params: ["result: character", "item-1: any", "...item-n?: any"]
  },
  CATT: {
    label: "CALL CATT(result, item-1 <, ...item-n>)",
    params: ["result: character", "item-1: any", "...item-n?: any"]
  },
  CATX: {
    label: "CALL CATX(delimiter, result, item-1 <, ...item-n>)",
    params: ["delimiter: character", "result: character", "item-1: any", "...item-n?: any"]
  },
  LABEL: {
    label: "CALL LABEL(variable, label)",
    params: ["variable: any", "label: character"]
  },
  VNAME: {
    label: "CALL VNAME(variable, name)",
    params: ["variable: any", "name: character"]
  },
  VNEXT: {
    label: "CALL VNEXT(variable <, type, length>)",
    params: ["variable: any", "type?: character", "length?: numeric"]
  },
  SET: {
    label: "CALL SET(data-set-id)",
    params: ["data-set-id: numeric"]
  },
  STREAMINIT: {
    label: "CALL STREAMINIT(seed)",
    params: ["seed: numeric"]
  },
  RANUNI: {
    label: "CALL RANUNI(seed, x)",
    params: ["seed: numeric", "x: numeric"]
  },
  RANNOR: {
    label: "CALL RANNOR(seed, x)",
    params: ["seed: numeric", "x: numeric"]
  },
  SLEEP: {
    label: "CALL SLEEP(time <, unit>)",
    params: ["time: numeric", "unit?: numeric"]
  },
  SYSTEM: {
    label: "CALL SYSTEM(command)",
    params: ["command: character"]
  },
  MODULE: {
    label: "CALL MODULE(routine-name <, argument-1, ...>)",
    params: ["routine-name: character", "...arguments?: any"]
  },
  IS8601_CONVERT: {
    label: "CALL IS8601_CONVERT(convert-from, convert-to, from-value, to-value)",
    params: ["convert-from: character", "convert-to: character", "from-value: any", "to-value: any"]
  },
  ALLCOMB: {
    label: "CALL ALLCOMB(n, k, variable-1 <, ...variable-n>)",
    params: ["n: numeric", "k: numeric", "variable-1: any", "...variable-n?: any"]
  },
  ALLPERM: {
    label: "CALL ALLPERM(n, variable-1 <, ...variable-n>)",
    params: ["n: numeric", "variable-1: any", "...variable-n?: any"]
  }
};
function buildCallOverlaySignatureHelp(overlay, helpText, activeParam) {
  const parameters = overlay.params.map((p) => import_node7.ParameterInformation.create(p));
  return {
    signatures: [
      {
        label: overlay.label,
        documentation: helpText ? cleanDocText(helpText) : void 0,
        parameters
      }
    ],
    activeSignature: 0,
    activeParameter: parameters.length > 0 ? Math.min(activeParam, parameters.length - 1) : 0
  };
}

// src/formatting.ts
var BLOCK_NODE_TYPES = /* @__PURE__ */ new Set([
  NODE_TYPES.data_step,
  NODE_TYPES.proc_generic_step,
  NODE_TYPES.macro_definition,
  NODE_TYPES.do_block,
  NODE_TYPES.macro_do_block,
  NODE_TYPES.select_statement,
  NODE_TYPES.fcmp_function_block,
  NODE_TYPES.fcmp_subroutine_block,
  NODE_TYPES.gtl_define_block,
  NODE_TYPES.gtl_begingraph_block,
  NODE_TYPES.gtl_layout_block,
  NODE_TYPES.gtl_attrmap_block,
  NODE_TYPES.gtl_container_block,
  NODE_TYPES.template_define_block,
  NODE_TYPES.report_compute_statement,
  NODE_TYPES.rsubmit_block,
  NODE_TYPES.submit_block,
  NODE_TYPES.ds2_block,
  NODE_TYPES.iml_module_block
]);
var TRANSPARENT_WRAPPERS = /* @__PURE__ */ new Set([
  "source_file",
  NODE_TYPES.proc_step,
  "global_statement",
  "macro_statement",
  "proc_body"
]);
var COMMENT_NODE_TYPES = /* @__PURE__ */ new Set([
  "block_comment",
  "line_comment",
  "macro_comment"
]);
var IF_NODE_TYPES = /* @__PURE__ */ new Set([
  "if_statement",
  "macro_if_statement"
]);
var SQL_STATEMENT_TYPES = /* @__PURE__ */ new Set([
  "sql_select_statement",
  NODE_TYPES.sql_create_table,
  NODE_TYPES.sql_create_view,
  "sql_insert_into",
  "sql_delete_statement",
  "sql_update_statement"
]);
var SQL_CLAUSE_NODE_TYPES = /* @__PURE__ */ new Set([
  "sql_from_clause",
  "sql_join_clause",
  "sql_where_clause",
  "sql_group_by_clause",
  "sql_having_clause",
  "sql_order_by_clause",
  "sql_into_clause"
]);
var SQL_CLAUSE_KEYWORDS = /* @__PURE__ */ new Set([
  "select",
  "union",
  "except",
  "intersect",
  "values",
  "set"
]);
var CLOSING_TOKENS = /* @__PURE__ */ new Set([
  "run",
  "quit",
  "cancel",
  "end",
  "%end",
  "%mend",
  "endsub",
  "endcomp",
  "endgraph",
  "endlayout",
  NODE_TYPES.gtl_end_keyword,
  "enddiscreteattrmap",
  "endrangeattrmap",
  "endcell",
  "endcellheader",
  "endsidebar",
  "endcolumnaxes",
  "endrowaxes",
  "endinnermargin",
  "endrsubmit",
  "endsubmit",
  "enddata",
  "endpackage",
  "endthread",
  "finish",
  ";"
]);
var MAX_DEPTH = 50;
var CLOSING_DELIM_ONLY_RE = /^\s*[\)\]\}]*;?\s*$/;
function clampTabSize(tabSize) {
  if (!tabSize || tabSize <= 0 || !Number.isFinite(tabSize)) return 2;
  return Math.min(Math.max(Math.round(tabSize), 1), 8);
}
function getLeadingWhitespaceLength(line) {
  let count = 0;
  while (count < line.length && (line[count] === " " || line[count] === "	")) {
    count++;
  }
  return count;
}
function visualWidth(ws, tabSize) {
  let width = 0;
  for (let i = 0; i < ws.length; i++) {
    width += ws[i] === "	" ? tabSize : 1;
  }
  return width;
}
function isClosingDelimiterOnlyLine(line) {
  return line.trim().length > 0 && CLOSING_DELIM_ONLY_RE.test(line);
}
function setLineDepth(ctx, line, depth) {
  if (line < 0 || line >= ctx.lines.length) return;
  if (ctx.verbatimRanges.has(line) || ctx.commentShifts.has(line)) return;
  if (!ctx.indentMap.has(line)) {
    ctx.indentMap.set(line, Math.min(depth, MAX_DEPTH));
  }
}
function formatDocumentAllEdits(doc, parser3, tabSizeOpt) {
  const text = doc.getText();
  const tree = parser3.parse(text);
  if (!tree) return null;
  const tabSize = clampTabSize(tabSizeOpt);
  const indentEdits = computeIndentEdits(tree.rootNode, text, tabSize);
  return computeAlignmentEdits(tree.rootNode, text, indentEdits, tabSize);
}
function handleFormat(params, documents2, parser3) {
  const doc = documents2.get(params.textDocument.uri);
  if (!doc) return null;
  return formatDocumentAllEdits(doc, parser3, params.options?.tabSize);
}
function handleRangeFormat(params, documents2, parser3) {
  const doc = documents2.get(params.textDocument.uri);
  if (!doc) return null;
  const allEdits = formatDocumentAllEdits(doc, parser3, params.options?.tabSize);
  if (!allEdits) return null;
  const startLine = params.range.start.line;
  const endLine = params.range.end.line;
  return allEdits.filter(
    (e) => e.range.start.line >= startLine && e.range.start.line <= endLine
  );
}
function collectVerbatimRanges(rootNode) {
  const ranges = /* @__PURE__ */ new Set();
  const cardsNodes = findNodesByType(rootNode, NODE_TYPES.cards_statement);
  const cards4Nodes = findNodesByType(rootNode, NODE_TYPES.cards4_statement);
  for (const node of [...cardsNodes, ...cards4Nodes]) {
    for (let line = node.startPosition.row; line <= node.endPosition.row; line++) {
      ranges.add(line);
    }
  }
  const submitBlocks = findNodesByType(rootNode, NODE_TYPES.submit_block);
  for (const sub of submitBlocks) {
    const emb = sub.childForFieldName("body");
    if (!emb) continue;
    const endToken = sub.children.find((c) => !c.isNamed && c.type.toLowerCase() === "endsubmit");
    const startLine = emb.startPosition.row === sub.startPosition.row ? emb.startPosition.row + 1 : emb.startPosition.row;
    const endLine = endToken && emb.endPosition.row === endToken.startPosition.row ? emb.endPosition.row - 1 : emb.endPosition.row;
    for (let line = startLine; line <= endLine; line++) {
      ranges.add(line);
    }
  }
  const stringNodes = [
    ...findNodesByType(rootNode, "single_quoted_string"),
    ...findNodesByType(rootNode, "double_quoted_string")
  ];
  for (const str of stringNodes) {
    if (str.endPosition.row > str.startPosition.row) {
      for (let line = str.startPosition.row + 1; line <= str.endPosition.row; line++) {
        ranges.add(line);
      }
    }
  }
  return ranges;
}
function computeIndentEdits(rootNode, text, tabSize) {
  tabSize = clampTabSize(tabSize);
  const lines = text.split(/\r?\n/);
  const ctx = {
    lines,
    indentMap: /* @__PURE__ */ new Map(),
    verbatimRanges: collectVerbatimRanges(rootNode),
    commentShifts: /* @__PURE__ */ new Map()
  };
  formatNode(rootNode, 0, ctx);
  const edits = [];
  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    if (ctx.verbatimRanges.has(lineIdx)) continue;
    const lineContent = lines[lineIdx];
    if (lineContent.trim().length === 0) continue;
    const origWsLen = getLeadingWhitespaceLength(lineContent);
    const origWs = lineContent.slice(0, origWsLen);
    const commentShift = ctx.commentShifts.get(lineIdx);
    if (commentShift) {
      if (commentShift.preserveOnly) continue;
      const openLine = commentShift.openLine;
      const openDepth = ctx.indentMap.get(openLine) ?? 0;
      const targetOpenSpaces = openDepth * tabSize;
      const origOpenWsLen = getLeadingWhitespaceLength(lines[openLine]);
      const origOpenVisual = visualWidth(lines[openLine].slice(0, origOpenWsLen), tabSize);
      const delta = targetOpenSpaces - origOpenVisual;
      if (delta === 0) continue;
      const origVisual = visualWidth(origWs, tabSize);
      const targetSpaces2 = Math.max(0, origVisual + delta);
      const targetText2 = " ".repeat(targetSpaces2);
      if (origWs !== targetText2) {
        edits.push({
          range: {
            start: { line: lineIdx, character: 0 },
            end: { line: lineIdx, character: origWsLen }
          },
          newText: targetText2
        });
      }
      continue;
    }
    const depth = ctx.indentMap.get(lineIdx) ?? 0;
    const targetSpaces = depth * tabSize;
    const targetText = " ".repeat(targetSpaces);
    if (origWs !== targetText) {
      edits.push({
        range: {
          start: { line: lineIdx, character: 0 },
          end: { line: lineIdx, character: origWsLen }
        },
        newText: targetText
      });
    }
  }
  return edits;
}
function formatNode(node, depth, ctx) {
  if (depth > MAX_DEPTH || node.type === "ERROR") return;
  if (COMMENT_NODE_TYPES.has(node.type)) {
    formatComment(node, depth, ctx);
    return;
  }
  if (TRANSPARENT_WRAPPERS.has(node.type)) {
    for (const child of node.children) {
      formatNode(child, depth, ctx);
    }
    return;
  }
  if (IF_NODE_TYPES.has(node.type)) {
    formatIfStatement(node, depth, ctx);
    return;
  }
  if (node.type === "when_clause") {
    formatWhenClause(node, depth, ctx);
    return;
  }
  if (node.type === "otherwise_clause") {
    formatOtherwiseClause(node, depth, ctx);
    return;
  }
  if (BLOCK_NODE_TYPES.has(node.type)) {
    formatBlock(node, depth, ctx);
    return;
  }
  if (SQL_STATEMENT_TYPES.has(node.type)) {
    formatSqlStatement(node, depth, ctx);
    return;
  }
  formatStatement(node, depth, ctx);
}
function formatComment(node, depth, ctx) {
  const openLine = node.startPosition.row;
  setLineDepth(ctx, openLine, depth);
  const endLine = node.endPosition.row;
  if (endLine > openLine) {
    const lineText = ctx.lines[openLine] ?? "";
    const preserveOnly = node.startPosition.column > getLeadingWhitespaceLength(lineText);
    for (let line = openLine + 1; line <= endLine; line++) {
      if (!ctx.verbatimRanges.has(line) && !ctx.commentShifts.has(line)) {
        ctx.commentShifts.set(line, { openLine, preserveOnly });
      }
    }
  }
}
function formatIfStatement(node, depth, ctx) {
  const openLine = node.startPosition.row;
  setLineDepth(ctx, openLine, depth);
  let phase = "cond";
  let anchorLine = openLine;
  for (const child of node.children) {
    if (child.type === "ERROR") continue;
    if (COMMENT_NODE_TYPES.has(child.type)) {
      formatComment(child, depth, ctx);
      continue;
    }
    const lowerType = child.type.toLowerCase();
    if (!child.isNamed && (lowerType === "if" || lowerType === "%if")) {
      setLineDepth(ctx, child.startPosition.row, depth);
      continue;
    }
    if (!child.isNamed && (lowerType === "then" || lowerType === "%then")) {
      setLineDepth(ctx, child.startPosition.row, depth);
      phase = "then";
      anchorLine = child.endPosition.row;
      continue;
    }
    if (!child.isNamed && (lowerType === "else" || lowerType === "%else")) {
      setLineDepth(ctx, child.startPosition.row, depth);
      phase = "else";
      anchorLine = child.endPosition.row;
      continue;
    }
    if (!child.isNamed && lowerType === ";") {
      if (child.startPosition.row > openLine) {
        setLineDepth(ctx, child.startPosition.row, depth);
      }
      continue;
    }
    if (phase === "cond") {
      if (child.startPosition.row === openLine) {
        formatStatement(child, depth, ctx);
      } else {
        formatStatement(child, depth + 1, ctx);
      }
    } else {
      const branchDepth = child.startPosition.row === anchorLine ? depth : depth + 1;
      formatNode(child, branchDepth, ctx);
    }
  }
}
function formatWhenClause(node, depth, ctx) {
  const openLine = node.startPosition.row;
  setLineDepth(ctx, openLine, depth);
  let pastParen = false;
  let anchorLine = openLine;
  for (const child of node.children) {
    if (child.type === "ERROR") continue;
    if (COMMENT_NODE_TYPES.has(child.type)) {
      const cDepth = child.startPosition.row === openLine ? depth : depth + 1;
      formatComment(child, cDepth, ctx);
      continue;
    }
    if (!pastParen) {
      if (!child.isNamed && child.type === ")") {
        pastParen = true;
        anchorLine = child.endPosition.row;
        if (child.startPosition.row > openLine && isClosingDelimiterOnlyLine(ctx.lines[child.startPosition.row] ?? "")) {
          setLineDepth(ctx, child.startPosition.row, depth);
        }
      } else if (child.startPosition.row > openLine) {
        formatStatement(child, depth + 1, ctx);
      } else if (child.endPosition.row > openLine) {
        formatStatement(child, depth, ctx);
      }
      continue;
    }
    const branchDepth = child.startPosition.row === anchorLine ? depth : depth + 1;
    formatNode(child, branchDepth, ctx);
  }
}
function formatOtherwiseClause(node, depth, ctx) {
  const openLine = node.startPosition.row;
  setLineDepth(ctx, openLine, depth);
  let pastKeyword = false;
  let anchorLine = openLine;
  for (const child of node.children) {
    if (child.type === "ERROR") continue;
    if (!pastKeyword) {
      if (!child.isNamed && child.type.toLowerCase() === "otherwise") {
        pastKeyword = true;
        anchorLine = child.endPosition.row;
      }
      continue;
    }
    if (COMMENT_NODE_TYPES.has(child.type)) {
      const cDepth = child.startPosition.row === openLine ? depth : depth + 1;
      formatComment(child, cDepth, ctx);
      continue;
    }
    const branchDepth = child.startPosition.row === anchorLine ? depth : depth + 1;
    formatNode(child, branchDepth, ctx);
  }
}
function formatBlock(block, depth, ctx) {
  const openLine = block.startPosition.row;
  setLineDepth(ctx, openLine, depth);
  let headerEnded = false;
  for (const child of block.children) {
    if (child.type === "ERROR") continue;
    if (!headerEnded) {
      if (COMMENT_NODE_TYPES.has(child.type)) {
        const cDepth = child.startPosition.row === openLine ? depth : depth + 1;
        formatComment(child, cDepth, ctx);
        continue;
      }
      if (!child.isNamed && child.type === ";") {
        if (child.startPosition.row > openLine) {
          setLineDepth(ctx, child.startPosition.row, depth);
        }
        headerEnded = true;
        continue;
      }
      if (child.startPosition.row === openLine) {
        if (child.endPosition.row > openLine) {
          formatStatement(child, depth, ctx);
        }
      } else {
        formatStatement(child, depth + 1, ctx);
      }
      continue;
    }
    if (!child.isNamed && CLOSING_TOKENS.has(child.type.toLowerCase())) {
      setLineDepth(ctx, child.startPosition.row, depth);
      continue;
    }
    formatNode(child, depth + 1, ctx);
  }
}
function formatSqlStatement(node, depth, ctx) {
  const openLine = node.startPosition.row;
  setLineDepth(ctx, openLine, depth);
  let anchorLine = openLine;
  for (const child of node.children) {
    if (child.type === "ERROR") continue;
    if (COMMENT_NODE_TYPES.has(child.type)) {
      formatComment(child, depth, ctx);
      continue;
    }
    if (BLOCK_NODE_TYPES.has(child.type)) {
      formatNode(child, depth, ctx);
      continue;
    }
    if (SQL_CLAUSE_NODE_TYPES.has(child.type)) {
      formatStatement(child, depth, ctx);
      anchorLine = child.endPosition.row;
      continue;
    }
    if (!child.isNamed && SQL_CLAUSE_KEYWORDS.has(child.type.toLowerCase())) {
      setLineDepth(ctx, child.startPosition.row, depth);
      anchorLine = child.endPosition.row;
      continue;
    }
    if (!child.isNamed && child.type === ";") {
      if (child.startPosition.row > openLine) {
        setLineDepth(ctx, child.startPosition.row, depth);
      }
      continue;
    }
    if (child.type === "sql_select_list") {
      formatSqlList(child, depth, anchorLine, ctx);
      continue;
    }
    if (child.startPosition.row === anchorLine) {
      formatStatement(child, depth, ctx);
    } else {
      formatStatement(child, depth + 1, ctx);
    }
  }
}
function formatSqlList(node, depth, anchorLine, ctx) {
  for (const child of node.children) {
    if (child.type === "ERROR") continue;
    if (COMMENT_NODE_TYPES.has(child.type)) {
      formatComment(child, child.startPosition.row === anchorLine ? depth : depth + 1, ctx);
      continue;
    }
    if (BLOCK_NODE_TYPES.has(child.type) || SQL_STATEMENT_TYPES.has(child.type)) {
      formatNode(child, depth + 1, ctx);
      continue;
    }
    if (child.endPosition.row > child.startPosition.row) {
      formatSqlList(child, depth, anchorLine, ctx);
    } else if (child.startPosition.row > anchorLine) {
      setLineDepth(
        ctx,
        child.startPosition.row,
        isClosingDelimiterOnlyLine(ctx.lines[child.startPosition.row] ?? "") ? depth : depth + 1
      );
    }
  }
}
function formatStatement(node, depth, ctx) {
  if (depth > MAX_DEPTH || node.type === "ERROR") return;
  const startLine = node.startPosition.row;
  const endLine = node.endPosition.row;
  setLineDepth(ctx, startLine, depth);
  if (endLine === startLine) return;
  walkStatementChildren(node, startLine, depth, ctx);
  for (let line = startLine + 1; line <= endLine; line++) {
    const lineText = ctx.lines[line] ?? "";
    setLineDepth(ctx, line, isClosingDelimiterOnlyLine(lineText) ? depth : depth + 1);
  }
}
function walkStatementChildren(node, stmtStartLine, stmtDepth, ctx) {
  for (const child of node.children) {
    if (child.type === "ERROR") continue;
    if (COMMENT_NODE_TYPES.has(child.type) || BLOCK_NODE_TYPES.has(child.type) || IF_NODE_TYPES.has(child.type) || SQL_STATEMENT_TYPES.has(child.type)) {
      const childDepth = child.startPosition.row === stmtStartLine ? stmtDepth : stmtDepth + 1;
      formatNode(child, childDepth, ctx);
      continue;
    }
    if (child.endPosition.row > child.startPosition.row && child.childCount > 0) {
      walkStatementChildren(child, stmtStartLine, stmtDepth, ctx);
    }
  }
}
function computeAlignmentEdits(rootNode, text, indentEdits, _tabSize) {
  const lines = text.split(/\r?\n/);
  const indentAdjustments = /* @__PURE__ */ new Map();
  for (const edit of indentEdits) {
    indentAdjustments.set(edit.range.start.line, edit.newText.length);
  }
  const allAssignments = findNodesByType(rootNode, NODE_TYPES.assignment_statement);
  const dataStepAssignments = allAssignments.filter((node) => {
    if (isInsideMacroDefinition(node)) return false;
    const lineText = lines[node.startPosition.row] ?? "";
    if (node.startPosition.column !== getLeadingWhitespaceLength(lineText)) return false;
    const prev = node.previousNamedSibling;
    const next = node.nextNamedSibling;
    if (prev && prev.endPosition.row === node.startPosition.row && !COMMENT_NODE_TYPES.has(prev.type) || next && next.startPosition.row === node.endPosition.row && !COMMENT_NODE_TYPES.has(next.type)) {
      return false;
    }
    return true;
  });
  const groups = groupContiguousAssignments(dataStepAssignments);
  const alignmentEdits = [];
  const alignedLines = /* @__PURE__ */ new Set();
  for (const group of groups) {
    if (group.length < 2) continue;
    const eqPositions = [];
    for (const node of group) {
      const eqToken = findEqualsToken(node);
      if (!eqToken) continue;
      const line = eqToken.startPosition.row;
      const origEqCol = eqToken.startPosition.column;
      const indentAdj = indentAdjustments.get(line);
      let adjustedEqCol = origEqCol;
      if (indentAdj !== void 0) {
        const origIndent = getLeadingWhitespaceLength(lines[line]);
        adjustedEqCol = indentAdj + (origEqCol - origIndent);
      }
      eqPositions.push({ node, eqCol: adjustedEqCol, line });
    }
    if (eqPositions.length < 2) continue;
    const targetCol = Math.max(...eqPositions.map((p) => p.eqCol));
    for (const pos of eqPositions) {
      if (pos.eqCol < targetCol) {
        const paddingNeeded = targetCol - pos.eqCol;
        const eqToken = findEqualsToken(pos.node);
        const eqLine = eqToken.startPosition.row;
        const indentAdj = indentAdjustments.get(eqLine);
        const origIndent = getLeadingWhitespaceLength(lines[eqLine]);
        const finalIndent = indentAdj !== void 0 ? indentAdj : origIndent;
        const eqCol = eqToken.startPosition.column;
        alignmentEdits.push({
          range: {
            start: { line: eqLine, character: 0 },
            end: { line: eqLine, character: eqCol + 1 }
          },
          newText: " ".repeat(finalIndent) + lines[eqLine].substring(origIndent, eqCol) + " ".repeat(paddingNeeded) + "="
        });
        alignedLines.add(eqLine);
      }
    }
  }
  const mergedEdits = [];
  for (const edit of indentEdits) {
    if (alignedLines.has(edit.range.start.line)) continue;
    mergedEdits.push(edit);
  }
  mergedEdits.push(...alignmentEdits);
  return mergedEdits;
}
function findEqualsToken(node) {
  for (const child of node.children) {
    if (child.type === "=") return child;
  }
  return null;
}
function isInsideMacroDefinition(node) {
  let current = node.parent;
  while (current) {
    if (current.type === NODE_TYPES.macro_definition) return true;
    current = current.parent;
  }
  return false;
}
function groupContiguousAssignments(assignments) {
  if (assignments.length === 0) return [];
  const parentGroups = /* @__PURE__ */ new Map();
  for (const node of assignments) {
    const parent = node.parent;
    if (!parent) continue;
    const parentId = parent.id;
    if (!parentGroups.has(parentId)) {
      parentGroups.set(parentId, { parent, nodes: [] });
    }
    parentGroups.get(parentId).nodes.push(node);
  }
  const result = [];
  for (const { parent, nodes } of parentGroups.values()) {
    nodes.sort((a, b) => a.startIndex - b.startIndex);
    let currentGroup = [nodes[0]];
    for (let i = 1; i < nodes.length; i++) {
      const prev = nodes[i - 1];
      const curr = nodes[i];
      const sameLine = curr.startPosition.row === prev.startPosition.row;
      const hasBlankLine = curr.startPosition.row > prev.endPosition.row + 1;
      if (!sameLine && !hasBlankLine && !hasNonAssignmentSiblingBetween(parent, prev, curr)) {
        currentGroup.push(curr);
      } else {
        if (currentGroup.length >= 2) result.push(currentGroup);
        currentGroup = [curr];
      }
    }
    if (currentGroup.length >= 2) result.push(currentGroup);
  }
  return result;
}
function hasNonAssignmentSiblingBetween(parent, prev, curr) {
  const prevStart = prev.startIndex;
  const currStart = curr.startIndex;
  for (const child of parent.children) {
    if (child.startIndex > prevStart && child.startIndex < currStart) {
      if (child.type !== NODE_TYPES.assignment_statement) {
        return true;
      }
    }
  }
  return false;
}

// src/formatting-ontype.ts
function handleOnTypeFormat(params, documents2, parser3) {
  const ch = params.ch;
  if (ch !== "\n") {
    return [];
  }
  const doc = documents2.get(params.textDocument.uri);
  if (!doc) return null;
  const text = doc.getText();
  const tree = parser3.parse(text);
  if (!tree) return null;
  const tabSize = clampTabSize2(params.options?.tabSize);
  const allEdits = computeIndentEdits(tree.rootNode, text, tabSize);
  const targetLine = params.position.line;
  return allEdits.filter((e) => e.range.start.line === targetLine);
}
function clampTabSize2(tabSize) {
  if (!tabSize || tabSize <= 0 || !Number.isFinite(tabSize)) return 2;
  return Math.min(Math.max(Math.round(tabSize), 1), 8);
}

// src/hover.ts
import path3 from "node:path";
function findPerProcOption(pubProc, optionName, contextStmt) {
  const upper = optionName.replace(/=+$/, "").toUpperCase();
  const stmts = pubProc.statements ?? [];
  const prioritized = contextStmt ? [
    ...stmts.filter(
      (s) => (s.name ?? "").toUpperCase() === contextStmt.toUpperCase() || (s.aliases ?? []).some((a) => a.toUpperCase() === contextStmt.toUpperCase())
    ),
    ...stmts.filter((s) => /^PROC\b/i.test(s.name ?? "")),
    ...stmts
  ] : [
    ...stmts.filter((s) => /^PROC\b/i.test(s.name ?? "")),
    ...stmts.filter((s) => !/^PROC\b/i.test(s.name ?? ""))
  ];
  const seen = /* @__PURE__ */ new Set();
  for (const stmt of prioritized) {
    if (seen.has(stmt)) continue;
    seen.add(stmt);
    const hit = findPubsdataArg(stmt.arguments, upper);
    if (hit) {
      const help = hit.description ?? hit.help ?? "";
      if (help || hit.name) {
        const docUrl = buildSupportSiteUrl(
          stmt.supportSiteInformation ?? pubProc.supportSiteInformation,
          stmt.supportSiteTargetFile,
          hit.supportSiteTargetFragment
        );
        return {
          name: hit.name ?? `${upper}=`,
          help: help || `Option for ${stmt.name ?? `PROC ${pubProc.name ?? ""}`}`,
          docUrl
        };
      }
    }
  }
  return void 0;
}
function lookupFormatDoc(rawFormat, data) {
  const cleaned = rawFormat.trim().toUpperCase();
  const withDot = cleaned.endsWith(".") ? cleaned : `${cleaned}.`;
  const stemMatch = withDot.match(/^(\$?[A-Z_]*?)\d*(?:\.\d*)?\.?$/);
  const stem = stemMatch ? stemMatch[1] : "";
  const hasDecimal = /\.\d+/.test(cleaned);
  const candidates = /* @__PURE__ */ new Set([cleaned, withDot]);
  if (stem === "$" || !stem) {
    if (cleaned.startsWith("$")) {
      candidates.add("$W.");
      candidates.add("$W.D");
      candidates.add("$.");
    } else {
      candidates.add(hasDecimal ? "W.D" : "W.");
      candidates.add("W.D");
      candidates.add("W.");
    }
  } else {
    if (hasDecimal) {
      candidates.add(`${stem}W.D`);
      candidates.add(`${stem}W.`);
    } else {
      candidates.add(`${stem}W.`);
      candidates.add(`${stem}W.D`);
    }
    candidates.add(`${stem}.`);
    candidates.add(stem);
  }
  for (const key of candidates) {
    const fmtHelp = data.formats.get(key);
    if (fmtHelp) return { baseName: key, help: fmtHelp, kindLabel: "format" };
  }
  for (const key of candidates) {
    const infHelp = data.informats.get(key);
    if (infHelp) return { baseName: key, help: infHelp, kindLabel: "informat" };
  }
  return null;
}
function handleHover(params, symbolIndex3, documents2, parser3) {
  const doc = documents2.get(params.textDocument.uri);
  if (!doc) return null;
  const docText = doc.getText();
  const tree = parser3.parse(docText);
  if (!tree) return null;
  const tsPos = lspPosToTsPoint(params.position, docText);
  const cursorNode = findNodeAtPosition(tree.rootNode, tsPos.row, tsPos.column);
  const cursor = identifyCursorSymbol(
    params.position,
    doc,
    tree.rootNode,
    symbolIndex3
  );
  if (!cursor) return null;
  const data = loadCatalogData();
  switch (cursor.kind) {
    case SYMBOL_KINDS.PROC: {
      const upper = cursor.name.toUpperCase();
      const entry = PROC_CATALOG[upper];
      const pub = data.pubsdataProcedures.get(upper);
      if (!entry && !pub) return null;
      return buildHover(cursor.range, renderProcHover(entry ?? synthProc(cursor.name), pub));
    }
    case SYMBOL_KINDS.FCMP_FUNCTION: {
      const fcmpEntry = symbolIndex3.lookup(cursor.name).find((e) => e.kind === SYMBOL_KINDS.FCMP_FUNCTION);
      if (!fcmpEntry) return null;
      return renderFcmpEntryHover(fcmpEntry, cursor.range);
    }
    case SYMBOL_KINDS.FUNCTION: {
      const upper = cursor.name.toUpperCase();
      const entry = FUNCTION_CATALOG[upper];
      const pub = data.pubsdataFunctions.get(upper);
      if (entry || pub) {
        return buildHover(
          cursor.range,
          renderFunctionHover(entry ?? synthFunction(cursor.name), pub)
        );
      }
      const routineHelp = data.callRoutines.get(upper);
      if (routineHelp) {
        return buildHover(
          cursor.range,
          renderFunctionHover(
            { name: upper, params: [], returnType: "void", description: routineHelp },
            void 0,
            "CALL routine"
          )
        );
      }
      const hashDoc = data.hashMethodDocs.get(upper);
      if (hashDoc) {
        return buildHover(
          cursor.range,
          renderFunctionHover(
            { name: upper, params: [], returnType: "number", description: `${hashDoc.description}
Syntax: ${hashDoc.syntax}` },
            void 0,
            "hash package method"
          )
        );
      }
      const javaDoc = data.javaobjMethods.get(upper);
      if (javaDoc) {
        return buildHover(
          cursor.range,
          renderFunctionHover(
            { name: upper, params: [], returnType: "any", description: `${javaDoc.description}
Syntax: ${javaDoc.syntax}` },
            void 0,
            "JAVAOBJ method"
          )
        );
      }
      const hashHelp = data.hashPackageMethods.get(upper);
      if (hashHelp) {
        return buildHover(
          cursor.range,
          renderFunctionHover(
            { name: upper, params: [], returnType: "number", description: hashHelp },
            void 0,
            "hash package method"
          )
        );
      }
      if (cursor.contextProc?.toUpperCase() === "IML") {
        const imlFn = data.imlFunctions.get(upper);
        if (imlFn) {
          return buildHover(
            cursor.range,
            renderFunctionHover(
              { name: upper, params: [], returnType: "matrix", description: `${imlFn.description}
Syntax: ${imlFn.syntax}` },
              void 0,
              "IML function"
            )
          );
        }
        const imlCall = data.imlCallRoutines.get(upper);
        if (imlCall) {
          return buildHover(
            cursor.range,
            renderFunctionHover(
              { name: upper, params: [], returnType: "void", description: `${imlCall.description}
Syntax: ${imlCall.syntax}` },
              void 0,
              "IML CALL routine"
            )
          );
        }
      }
      if (cursor.contextProc?.toUpperCase() === "DS2") {
        const ds2Ctx = data.ds2ContextPrompts.get(upper);
        if (ds2Ctx?.[0]) {
          return buildHover(
            cursor.range,
            renderFunctionHover(
              {
                name: upper,
                params: ds2Ctx[0].parameters.map((p) => ({ name: p.name, type: "any", required: true })),
                returnType: "any",
                description: ds2Ctx[0].definition
              },
              void 0,
              "DS2 function"
            )
          );
        }
        const ds2Help = data.ds2Functions.get(upper);
        if (ds2Help) {
          return buildHover(
            cursor.range,
            renderFunctionHover(
              { name: upper, params: [], returnType: "any", description: ds2Help },
              void 0,
              "DS2 function"
            )
          );
        }
      }
      const sasCtx = data.sasContextPrompts.get(upper);
      if (sasCtx?.[0]) {
        return buildHover(
          cursor.range,
          renderFunctionHover(
            {
              name: upper,
              params: sasCtx[0].parameters.map((p) => ({ name: p.name, type: "any", required: true })),
              returnType: "any",
              description: sasCtx[0].definition
            },
            void 0,
            "SAS function"
          )
        );
      }
      const ds2HelpFallback = data.ds2Functions.get(upper);
      if (ds2HelpFallback) {
        return buildHover(
          cursor.range,
          renderFunctionHover(
            { name: upper, params: [], returnType: "any", description: ds2HelpFallback },
            void 0,
            "DS2 function"
          )
        );
      }
      const fcmpEntry = symbolIndex3.lookup(cursor.name).find((e) => e.kind === SYMBOL_KINDS.FCMP_FUNCTION);
      if (fcmpEntry) {
        return renderFcmpEntryHover(fcmpEntry, cursor.range);
      }
      return null;
    }
    case SYMBOL_KINDS.OPTION: {
      const upper = cursor.name.toUpperCase();
      if (cursor.contextStmt === "ODS") {
        const odsKey = upper.startsWith("ODS ") ? upper : `ODS ${upper}`;
        const normalizedOds = odsKey.startsWith("ODS TAGSETS.") && odsKey !== "ODS TAGSETS.RTF" ? "ODS MARKUP" : odsKey;
        const pubOds = data.pubsdataStatements.get(normalizedOds);
        if (pubOds) {
          return buildHover(cursor.range, renderStatementHover(pubOds));
        }
        const sdOds = data.serverDataProcedures.get("ODS")?.get(normalizedOds);
        if (sdOds) {
          return buildHover(
            cursor.range,
            renderStatementHover({ name: sdOds.name, description: sdOds.help })
          );
        }
        if (upper.startsWith("TAGSETS.")) {
          const tsHelp = data.odsTagsets.get(upper.replace(/^TAGSETS\./, ""));
          if (tsHelp) {
            return buildHover(
              cursor.range,
              renderStatementHover({ name: `ODS ${upper}`, description: tsHelp })
            );
          }
        }
      }
      if (cursor.contextProc === "STATGRAPH" || cursor.contextProc === "DEFINE_TAGSET" || cursor.contextProc === "DEFINE_EVENT") {
        const sdMap = data.serverDataProcedures.get(cursor.contextProc);
        const sdStmt = sdMap?.get(upper);
        if (sdStmt) {
          return buildHover(
            cursor.range,
            renderStatementHover({ name: sdStmt.name, description: sdStmt.help })
          );
        }
      }
      if (cursor.contextProc) {
        const procUpper = cursor.contextProc.toUpperCase();
        const pubProc = data.pubsdataProcedures.get(procUpper);
        if (pubProc) {
          const perProc = findPerProcOption(pubProc, cursor.name, cursor.contextStmt);
          if (perProc) {
            return buildHover(
              cursor.range,
              renderOptionHover(
                perProc.name,
                perProc.help,
                `PROC ${procUpper} option`,
                perProc.docUrl
              )
            );
          }
        }
        const sdProc = data.serverDataProcedures.get(procUpper);
        if (sdProc) {
          for (const st of sdProc.values()) {
            const hit = st.options.get(upper);
            if (hit?.help) {
              return buildHover(
                cursor.range,
                renderOptionHover(hit.name, hit.help, `${procUpper} option`)
              );
            }
          }
        }
      }
      if (cursor.contextStmt === "%MACRO") {
        const macroOpt = data.macroDefOptions.get(upper);
        if (macroOpt) {
          return buildHover(
            cursor.range,
            renderOptionHover(macroOpt.name, macroOpt.help, "Macro definition option")
          );
        }
      }
      if (cursor.contextStmt === "STYLE") {
        const styleAttr = data.styleAttributes.get(upper);
        if (styleAttr) {
          return buildHover(
            cursor.range,
            renderOptionHover(styleAttr.name, styleAttr.help, "ODS style attribute")
          );
        }
      }
      if (cursor.contextStmt?.startsWith("ODS")) {
        const odsKey = cursor.contextStmt.toUpperCase();
        const destShort = odsKey.replace(/^ODS\s+/i, "");
        const subOpts = data.odsOptionsSuboptions.get(destShort);
        const subHit = subOpts?.find((o) => o.name.replace(/=+$/, "").toUpperCase() === upper);
        if (subHit) {
          return buildHover(
            cursor.range,
            renderOptionHover(subHit.name, subHit.description, `${odsKey} OPTIONS() sub-option`)
          );
        }
        const normalizedOds = odsKey.startsWith("ODS TAGSETS.") && odsKey !== "ODS TAGSETS.RTF" ? "ODS MARKUP" : odsKey;
        const pubOds = data.pubsdataStatements.get(normalizedOds);
        const pubArg = findPubsdataArg(pubOds?.arguments, upper);
        if (pubArg && (pubArg.description || pubArg.help)) {
          const docUrl = buildSupportSiteUrl(
            pubOds?.supportSiteInformation,
            pubOds?.supportSiteTargetFile,
            pubArg.supportSiteTargetFragment
          );
          return buildHover(
            cursor.range,
            renderOptionHover(
              pubArg.name ?? upper,
              pubArg.description ?? pubArg.help ?? "",
              `${normalizedOds} option`,
              docUrl
            )
          );
        }
        const sdOdsOpt = data.serverDataProcedures.get("ODS")?.get(normalizedOds)?.options.get(upper) ?? data.statementOptions.get("ODS")?.get(upper);
        if (sdOdsOpt?.help) {
          return buildHover(
            cursor.range,
            renderOptionHover(sdOdsOpt.name, sdOdsOpt.help, `${normalizedOds} option`)
          );
        }
      }
      if (cursor.contextStmt) {
        const stmtUpper = cursor.contextStmt.toUpperCase();
        const pubStmt = data.pubsdataStatements.get(stmtUpper);
        const pubArg = findPubsdataArg(pubStmt?.arguments, upper);
        const sdOpt = data.statementOptions.get(stmtUpper)?.get(upper);
        const dataProcOpt = data.serverDataProcedures.get("DATA")?.get(stmtUpper)?.options.get(upper);
        const macroProcOpt = data.serverDataProcedures.get("MACRO")?.get(stmtUpper)?.options.get(upper);
        if (sdOpt && sdOpt.help) {
          const docUrl = buildSupportSiteUrl(
            pubStmt?.supportSiteInformation,
            pubStmt?.supportSiteTargetFile,
            pubArg?.supportSiteTargetFragment
          );
          return buildHover(
            cursor.range,
            renderOptionHover(sdOpt.name, sdOpt.help, `${stmtUpper} statement option`, docUrl)
          );
        }
        if (pubArg && (pubArg.description || pubArg.help)) {
          const docUrl = buildSupportSiteUrl(
            pubStmt?.supportSiteInformation,
            pubStmt?.supportSiteTargetFile,
            pubArg.supportSiteTargetFragment
          );
          return buildHover(
            cursor.range,
            renderOptionHover(
              pubArg.name ?? upper,
              pubArg.description ?? pubArg.help ?? "",
              `${stmtUpper} statement option`,
              docUrl
            )
          );
        }
        const procDataOpt = dataProcOpt ?? macroProcOpt;
        if (procDataOpt?.help) {
          return buildHover(
            cursor.range,
            renderOptionHover(procDataOpt.name, procDataOpt.help, `${stmtUpper} statement option`)
          );
        }
      }
      const key = `${upper}=`;
      const stepOpt = data.dataStepOptions.get(key);
      const setOpt = data.dataSetOptions.get(key);
      if (stepOpt || setOpt) {
        const help = stepOpt ?? setOpt ?? "";
        const label = stepOpt ? "DATA step option" : "data set option";
        return buildHover(cursor.range, renderOptionHover(key, help, label));
      }
      const styleFallback = data.styleAttributes.get(upper);
      if (styleFallback?.help) {
        return buildHover(
          cursor.range,
          renderOptionHover(styleFallback.name, styleFallback.help, "ODS style attribute")
        );
      }
      const statHelp = data.statisticsKeywords.get(upper);
      if (statHelp) {
        return buildHover(
          cursor.range,
          renderOptionHover(upper, statHelp, "statistic keyword")
        );
      }
      const fallback = COMMON_PROC_OPTIONS[key];
      if (fallback) {
        return buildHover(cursor.range, renderOptionHover(key, fallback.help, fallback.label));
      }
      return null;
    }
    case SYMBOL_KINDS.COLOR: {
      const upper = cursor.name.toUpperCase();
      const hit = data.sasColors.find((c) => c.name.toUpperCase() === upper);
      if (hit) {
        const cssHex = hit.hex.toUpperCase().startsWith("CX") ? `#${hit.hex.slice(2)}` : hit.hex;
        return buildHover(
          cursor.range,
          renderUserSymbolHover(hit.name, "SAS color", [
            cssHex ? `Hex: \`${cssHex}\` (\`${hit.hex}\`)` : "Named SAS color"
          ])
        );
      }
      if (/^cx([0-9a-f]{6})$/i.test(cursor.name)) {
        const cssHex = `#${cursor.name.slice(2).toUpperCase()}`;
        return buildHover(
          cursor.range,
          renderUserSymbolHover(cursor.name.toUpperCase(), "SAS RGB color", [
            `Hex: \`${cssHex}\``
          ])
        );
      }
      return null;
    }
    case SYMBOL_KINDS.LIBRARY: {
      const libEntries = symbolIndex3.lookup(cursor.name).filter((e) => e.kind === SYMBOL_KINDS.LIBRARY);
      if (libEntries.length > 0) {
        const entry = libEntries[0];
        const fileName = path3.basename(entry.uri) || entry.uri;
        return buildHover(
          cursor.range,
          renderUserSymbolHover(`LIBNAME ${entry.name}`, "library reference", [
            `Declared in \`${fileName}\` at line ${entry.range.start.line + 1}`
          ])
        );
      }
      const upper = cursor.name.toUpperCase();
      if (upper === "WORK") {
        return buildHover(
          cursor.range,
          renderUserSymbolHover("WORK", "built-in SAS library", [
            "Temporary SAS data library automatically assigned for the current session."
          ])
        );
      }
      if (upper === "SASHELP") {
        return buildHover(
          cursor.range,
          renderUserSymbolHover("SASHELP", "built-in SAS library", [
            "Read-only SAS sample and system catalog library."
          ])
        );
      }
      return null;
    }
    case SYMBOL_KINDS.DATASET: {
      const dsEntries = symbolIndex3.lookup(cursor.name).filter((e) => e.kind === SYMBOL_KINDS.DATASET);
      const preferred = cursor.contextLibrary ? dsEntries.find((e) => e.scope.toLowerCase() === cursor.contextLibrary.toLowerCase()) ?? dsEntries[0] : dsEntries[0];
      if (preferred) {
        const fileName = path3.basename(preferred.uri) || preferred.uri;
        return buildHover(
          cursor.range,
          renderUserSymbolHover(`${preferred.scope}.${preferred.name}`, "SAS dataset", [
            `Created in \`${fileName}\` at line ${preferred.range.start.line + 1}`
          ])
        );
      }
      return null;
    }
    case SYMBOL_KINDS.TEMPLATE: {
      const tmplEntry = symbolIndex3.lookup(cursor.name).find((e) => e.kind === SYMBOL_KINDS.TEMPLATE);
      if (!tmplEntry) return null;
      const fileName = path3.basename(tmplEntry.uri) || tmplEntry.uri;
      return buildHover(
        cursor.range,
        renderUserSymbolHover(`${tmplEntry.scope} ${tmplEntry.name}`, "PROC TEMPLATE definition", [
          `Defined in \`${fileName}\` at line ${tmplEntry.range.start.line + 1}`
        ])
      );
    }
    case SYMBOL_KINDS.MACRO_FUNCTION: {
      const upper = cursor.name.toUpperCase();
      const pub = data.pubsdataFunctions.get(`%${upper}`) ?? data.pubsdataFunctions.get(upper);
      const flatHelp = data.macroFunctions.get(`%${upper}`) ?? data.macroFunctions.get(upper) ?? data.autocallMacros.get(upper);
      if (!pub && !flatHelp) {
        const customMacro = customMacroRegistry.get(cursor.name);
        return customMacro ? renderCustomMacroHover(customMacro, cursor.range) : null;
      }
      const synthEntry = {
        name: `%${upper}`,
        params: pub?.syntax?.arguments?.map((a) => ({
          name: a.name ?? "argument",
          type: a.type ?? a.dataTypes?.[0] ?? "any",
          required: a.optional === false
        })) ?? [],
        returnType: "any",
        description: pub?.description ?? flatHelp ?? ""
      };
      return buildHover(cursor.range, renderFunctionHover(synthEntry, pub, "macro function"));
    }
    case SYMBOL_KINDS.FORMAT: {
      const hit = lookupFormatDoc(cursor.name, data);
      if (!hit) return null;
      return buildHover(
        cursor.range,
        renderFormatHover(cursor.name, hit.baseName, hit.help, hit.kindLabel)
      );
    }
    case SYMBOL_KINDS.STATEMENT:
    case SYMBOL_KINDS.KEYWORD: {
      const upper = normalizeNumberedStatement(cursor.name);
      if (cursor.contextStmt === "ODS") {
        const odsKey = upper.startsWith("ODS ") ? upper : `ODS ${upper}`;
        const normalizedOds = odsKey.startsWith("ODS TAGSETS.") && odsKey !== "ODS TAGSETS.RTF" ? "ODS MARKUP" : odsKey;
        const pubOds = data.pubsdataStatements.get(normalizedOds);
        if (pubOds) {
          return buildHover(cursor.range, renderStatementHover(pubOds));
        }
        const sdOds = data.serverDataProcedures.get("ODS")?.get(normalizedOds);
        if (sdOds) {
          return buildHover(
            cursor.range,
            renderStatementHover({ name: sdOds.name, description: sdOds.help })
          );
        }
        if (upper.startsWith("TAGSETS.")) {
          const tsHelp = data.odsTagsets.get(upper.replace(/^TAGSETS\./, ""));
          if (tsHelp) {
            return buildHover(
              cursor.range,
              renderStatementHover({ name: `ODS ${upper}`, description: tsHelp })
            );
          }
        }
      }
      if (cursor.contextProc === "STATGRAPH" || cursor.contextProc === "DEFINE_TAGSET" || cursor.contextProc === "DEFINE_EVENT") {
        const sdMap = data.serverDataProcedures.get(cursor.contextProc);
        const sdStmt = sdMap?.get(upper);
        if (sdStmt) {
          return buildHover(
            cursor.range,
            renderStatementHover({ name: sdStmt.name, description: sdStmt.help })
          );
        }
      }
      if (cursor.contextProc) {
        const pubProc = data.pubsdataProcedures.get(cursor.contextProc.toUpperCase());
        const procStmt = findPubsdataStatement(pubProc, upper);
        if (procStmt) {
          return buildHover(
            cursor.range,
            renderStatementHover(procStmt, pubProc?.supportSiteInformation)
          );
        }
      }
      const stmt = data.pubsdataStatements.get(upper);
      if (stmt) {
        return buildHover(cursor.range, renderStatementHover(stmt));
      }
      const sdDataStmt = data.serverDataProcedures.get("DATA")?.get(upper) ?? data.serverDataProcedures.get("MACRO")?.get(upper);
      if (sdDataStmt) {
        return buildHover(
          cursor.range,
          renderStatementHover({ name: sdDataStmt.name, description: sdDataStmt.help })
        );
      }
      if (cursor.contextProc?.toUpperCase() === "IML") {
        const imlStmt = data.imlStatements.get(upper);
        if (imlStmt) {
          return buildHover(
            cursor.range,
            renderStatementHover({ name: upper, description: imlStmt })
          );
        }
      }
      if (cursor.contextProc?.toUpperCase() === "DS2") {
        const ds2Kw = data.ds2Keywords.get(upper);
        if (ds2Kw) {
          return buildHover(
            cursor.range,
            renderStatementHover({ name: upper, description: ds2Kw })
          );
        }
      }
      const flatStmtHelp = data.dataStepStatements.get(upper) ?? data.globalStatements.get(upper) ?? data.globalProcedureStatements.get(upper) ?? data.macroStatements.get(upper) ?? data.statisticsKeywords.get(upper) ?? data.styleAttributes.get(upper)?.help ?? data.styleElements.get(upper) ?? data.styleLocations.get(upper);
      if (flatStmtHelp) {
        return buildHover(
          cursor.range,
          renderStatementHover({ name: upper, description: flatStmtHelp })
        );
      }
      return null;
    }
    case SYMBOL_KINDS.MACRO: {
      const macroEntry = symbolIndex3.lookup(cursor.name).find((e) => e.kind === SYMBOL_KINDS.MACRO);
      if (macroEntry) {
        const paramSig = (macroEntry.params ?? []).map((p) => p.defaultValue ? `${p.name}=${p.defaultValue}` : p.name).join(", ");
        const fileName = macroEntry.uri.split("/").pop() ?? macroEntry.uri;
        return buildHover(
          cursor.range,
          renderUserSymbolHover(`%${macroEntry.name}(${paramSig})`, "macro definition", [
            `Defined in \`${fileName}\` at line ${macroEntry.range.start.line + 1}`
          ])
        );
      }
      const customMacro = customMacroRegistry.get(cursor.name);
      if (customMacro) {
        return renderCustomMacroHover(customMacro, cursor.range);
      }
      const macroUpper = cursor.name.toUpperCase();
      const autocallHelp = data.autocallMacros.get(macroUpper) ?? data.armMacros.get(macroUpper) ?? data.armMacros.get(`%${macroUpper}`);
      if (autocallHelp) {
        const label = data.armMacros.has(macroUpper) || data.armMacros.has(`%${macroUpper}`) ? "ARM macro" : "autocall macro";
        return buildHover(
          cursor.range,
          renderUserSymbolHover(`%${macroUpper}`, label, [
            cleanDocText(autocallHelp)
          ])
        );
      }
      return null;
    }
    case SYMBOL_KINDS.VARIABLE:
    case SYMBOL_KINDS.PARAMETER: {
      const resolved = resolveMacroVarInScope(tree.rootNode, cursorNode, cursor.name);
      if (resolved) {
        const fileName = path3.basename(params.textDocument.uri) || params.textDocument.uri;
        const subtitle = resolved.kind === "parameter" ? `macro parameter (${resolved.scopeLabel})` : `macro variable (${resolved.scopeLabel})`;
        const details = [
          `Declared via \`${resolved.declaredVia}\` in \`${fileName}\` at line ${resolved.line + 1}`
        ];
        if (resolved.defaultValue !== void 0) {
          details.push(`Default: \`${resolved.defaultValue}\``);
        }
        if (resolved.value !== void 0) {
          details.push(`Value: \`${resolved.value}\``);
        }
        return buildHover(
          cursor.range,
          renderUserSymbolHover(`&${resolved.name}`, subtitle, details)
        );
      }
      const upper = cursor.name.toUpperCase();
      const autoEntry = AUTO_MACRO_VARS.find((v) => v.name.toUpperCase() === upper);
      const autoDesc = autoEntry?.description || data.autoVariables.get(upper);
      if (autoEntry || autoDesc) {
        return buildHover(
          cursor.range,
          renderUserSymbolHover(`&${autoEntry?.name ?? upper}`, "automatic macro variable", [
            autoDesc ? cleanDocText(autoDesc) : ""
          ])
        );
      }
      const symEntry = symbolIndex3.lookup(cursor.name).find((e) => e.kind === SYMBOL_KINDS.VARIABLE || e.kind === SYMBOL_KINDS.PARAMETER);
      if (symEntry) {
        const fileName = path3.basename(symEntry.uri);
        const kindDesc = symEntry.kind === SYMBOL_KINDS.PARAMETER ? `macro parameter (macro: \`%${symEntry.scope}\`)` : `macro variable (scope: \`${symEntry.scope}\`)`;
        return buildHover(
          cursor.range,
          renderUserSymbolHover(`&${symEntry.name}`, kindDesc, [
            `Declared in \`${fileName}\` at line ${symEntry.range.start.line + 1}`
          ])
        );
      }
      if (cursor.isExplicitMacroRef) {
        return buildHover(
          cursor.range,
          renderUserSymbolHover(`&${cursor.name}`, "macro variable", [
            "No static declaration found in current file or workspace."
          ])
        );
      }
      return null;
    }
    case SYMBOL_KINDS.DATA_VARIABLE: {
      const info = resolveDataStepVariable(cursorNode, cursor.name);
      if (!info) return null;
      const details = [];
      if (info.isFcmpParam) {
        details.push(`Parameter of \`${info.stepLabel}\``);
      }
      if (info.isArray && info.arrayDecl) {
        details.push(`Array: \`${info.arrayDecl}\``);
      }
      if (info.varType || info.length) {
        const typeStr = info.varType ?? "";
        const lenStr = info.length ? ` (\`${info.length}\`)` : "";
        details.push(`Type: ${typeStr}${lenStr}`.trim());
      }
      if (info.format) {
        details.push(`Format: \`${info.format}\``);
      }
      if (info.informat) {
        details.push(`Informat: \`${info.informat}\``);
      }
      if (info.label) {
        details.push(`Label: ${info.label}`);
      }
      if (info.retained) {
        details.push(
          `Retained${info.retainInitial ? ` (initial: \`${info.retainInitial}\`)` : ""}`
        );
      }
      if (info.assignedLine !== void 0) {
        const exprPart = info.assignedExpr ? `: \`${info.assignedExpr}\`` : "";
        details.push(`Assigned at line ${info.assignedLine + 1} in \`${info.stepLabel}\`${exprPart}`);
      } else if (info.declaredLine !== void 0) {
        details.push(`Declared at line ${info.declaredLine + 1} in \`${info.stepLabel}\``);
      }
      const subtitle = info.isArray ? "DATA step array" : info.isFcmpParam ? "FCMP parameter" : "DATA step variable";
      return buildHover(
        cursor.range,
        renderUserSymbolHover(info.name, subtitle, details)
      );
    }
    default:
      return null;
  }
}
function renderCustomMacroHover(customMacro, range) {
  const paramSig = (customMacro.parameters ?? []).map((p) => p.defaultValue ? `${p.name}=${p.defaultValue}` : p.name).join(", ");
  const details = [];
  if (customMacro.description) details.push(cleanDocText(customMacro.description));
  for (const p of customMacro.parameters ?? []) {
    details.push(
      `- \`${p.name}\`${p.defaultValue ? ` (default: \`${p.defaultValue}\`)` : ""}${p.description ? ` \u2014 ${p.description}` : ""}`
    );
  }
  return buildHover(
    range,
    renderUserSymbolHover(`%${customMacro.name}(${paramSig})`, "custom macro", details)
  );
}
function renderFcmpEntryHover(entry, range) {
  const paramsStr = (entry.params ?? []).map((p) => p.name).join(", ");
  const fileName = path3.basename(entry.uri) || entry.uri;
  return buildHover(
    range,
    renderUserSymbolHover(`${entry.name}(${paramsStr})`, `PROC FCMP ${entry.scope}`, [
      `Defined in \`${fileName}\` at line ${entry.range.start.line + 1}`
    ])
  );
}
function buildHover(range, markdown) {
  const contents = toMarkup(markdown);
  return { contents, range };
}
function synthProc(name) {
  return { name: name.toUpperCase(), statements: [], description: "" };
}
function synthFunction(name) {
  return { name: name.toUpperCase(), params: [], returnType: "any", description: "" };
}
var COMMON_PROC_OPTIONS = {
  "DATA=": {
    help: "Specifies the input SAS data set (or view) that the procedure reads. May be a one-level name (e.g. `mydata`) or a two-level `library.dataset` reference; macro variable references (`&ds`) are allowed.",
    label: "PROC option"
  },
  "OUT=": {
    help: "Specifies the name of the output SAS data set that the procedure creates.",
    label: "PROC option"
  }
};

// src/server.ts
import fs5 from "node:fs/promises";
var __dirname2 = path4.dirname(fileURLToPath2(import.meta.url));
var GRAMMAR_PATH = path4.resolve(__dirname2, "../grammars/tree-sitter-sas.wasm");
var SKIP_DIRS = /* @__PURE__ */ new Set([
  ".git",
  "node_modules",
  "target",
  "dist",
  "build",
  ".ts-cache",
  ".venv",
  "__pycache__"
]);
var connection = (0, import_node8.createConnection)(import_node8.ProposedFeatures.all);
var parser2 = null;
var symbolIndex2 = new SymbolIndex();
var rootUri = "";
connection.onInitialize(async (params) => {
  const encodings = params.capabilities.general?.positionEncodings;
  const encoding = encodings?.includes("utf-8") ? "utf-8" : "utf-16";
  setEncoding(encoding);
  await Parser.init();
  parser2 = new Parser();
  const language = await Language.load(GRAMMAR_PATH);
  parser2.setLanguage(language);
  setParser(parser2);
  connection.console.info(
    `SAS LSP server initialized (encoding: ${encoding}, grammar loaded)`
  );
  rootUri = params.rootUri ?? "";
  const initOpts = params.initializationOptions;
  if (initOpts?.customMacros) {
    customMacroRegistry.set(initOpts.customMacros);
  }
  const result = {
    capabilities: {
      textDocumentSync: import_node8.TextDocumentSyncKind.Incremental,
      codeActionProvider: true,
      definitionProvider: true,
      referencesProvider: true,
      documentHighlightProvider: true,
      foldingRangeProvider: true,
      renameProvider: {
        prepareProvider: true
      },
      documentSymbolProvider: true,
      workspaceSymbolProvider: true,
      completionProvider: {
        triggerCharacters: ["&", "%", "(", "."],
        resolveProvider: true
      },
      signatureHelpProvider: {
        triggerCharacters: ["(", ","]
      },
      hoverProvider: true,
      documentLinkProvider: {
        resolveProvider: false
      },
      semanticTokensProvider: {
        legend: SEMANTIC_TOKENS_LEGEND,
        full: true
      },
      documentFormattingProvider: true,
      documentRangeFormattingProvider: true,
      documentOnTypeFormattingProvider: {
        firstTriggerCharacter: "\n",
        moreTriggerCharacter: [";"]
      }
    }
  };
  return result;
});
connection.onInitialized(async () => {
  if (rootUri) {
    try {
      const rootPath = URI.parse(rootUri).fsPath;
      await scanWorkspaceFiles(rootPath, rootPath);
      connection.console.info(`Workspace scan complete for ${rootUri}`);
    } catch (err) {
      connection.console.error(`Workspace scan failed: ${err}`);
    }
  }
});
var documents = setupDocuments(connection, symbolIndex2);
documents.listen(connection);
connection.onCodeAction((params) => handleCodeAction(params));
connection.onDefinition(
  (params) => handleDefinition(params, symbolIndex2, documents, parser2)
);
connection.onReferences(
  (params) => handleReferences(params, symbolIndex2, documents, parser2)
);
connection.onRenameRequest(
  (params) => handleRename(params, symbolIndex2, documents, parser2)
);
connection.onPrepareRename(
  (params) => handlePrepareRename(params, symbolIndex2, documents, parser2)
);
connection.onDocumentSymbol(
  (params) => handleDocumentSymbols(params, documents, parser2)
);
connection.onWorkspaceSymbol(
  (params) => handleWorkspaceSymbols(params, symbolIndex2)
);
connection.onDocumentHighlight(
  (params) => handleDocumentHighlight(params, symbolIndex2, documents, parser2)
);
connection.onFoldingRanges(
  (params) => handleFoldingRanges(params, documents, parser2)
);
connection.onNotification("sas/setCustomMacros", (payload) => {
  try {
    customMacroRegistry.set(payload);
  } catch {
    customMacroRegistry.clear();
  }
});
connection.onCompletion(
  (params) => handleCompletion(params, symbolIndex2, documents, parser2)
);
connection.onCompletionResolve(
  (item) => handleResolve(item)
);
connection.onSignatureHelp(
  (params) => handleSignatureHelp(params, documents, parser2, symbolIndex2)
);
connection.onDocumentFormatting(
  (params) => handleFormat(params, documents, parser2)
);
connection.onDocumentRangeFormatting(
  (params) => handleRangeFormat(params, documents, parser2)
);
connection.onDocumentOnTypeFormatting(
  (params) => handleOnTypeFormat(params, documents, parser2)
);
connection.onHover(
  (params) => handleHover(params, symbolIndex2, documents, parser2)
);
connection.onDocumentLinks(
  (params) => handleDocumentLinks(params, documents, parser2, rootUri)
);
connection.languages.semanticTokens.on(
  (params) => handleSemanticTokensFull(params, documents, parser2, symbolIndex2)
);
connection.onDidChangeWatchedFiles(async (params) => {
  for (const change of params.changes) {
    if (!change.uri.toLowerCase().endsWith(".sas")) continue;
    if (change.type === import_node8.FileChangeType.Deleted) {
      symbolIndex2.removeFile(change.uri);
      continue;
    }
    try {
      const fsPath = URI.parse(change.uri).fsPath;
      const text = await fs5.readFile(fsPath, "utf-8");
      if (parser2) {
        const tree = parser2.parse(text);
        if (tree) {
          const normalizedUri = URI.file(fsPath).toString();
          symbolIndex2.updateFile(normalizedUri, tree.rootNode, text);
        }
      }
    } catch {
    }
  }
});
async function scanWorkspaceFiles(dirPath, _rootPath) {
  let entries;
  try {
    entries = await fs5.readdir(dirPath, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name) || entry.name.startsWith(".")) continue;
      await scanWorkspaceFiles(path4.join(dirPath, entry.name), dirPath);
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".sas")) {
      const fullPath = path4.join(dirPath, entry.name);
      try {
        const text = await fs5.readFile(fullPath, "utf-8");
        if (parser2) {
          const tree = parser2.parse(text);
          if (tree) {
            const uri = URI.file(fullPath).toString();
            symbolIndex2.updateFile(uri, tree.rootNode, text);
          }
        }
      } catch {
      }
    }
  }
}
connection.listen();
//# sourceMappingURL=server.js.map
